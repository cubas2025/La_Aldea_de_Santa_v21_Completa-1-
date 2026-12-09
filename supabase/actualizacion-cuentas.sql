-- =====================================================================
-- Cuentas registradas en el panel privado + códigos unidos a la cuenta.
-- Ejecútalo UNA vez en Supabase → SQL Editor → New query → Run,
-- DESPUÉS de actualizacion-codigos-seguros.sql y actualizacion-pack-colorear.sql.
--
-- Qué cambia:
--   1. /admin → «Cuentas»: ves todos los correos (y celulares) registrados, cuándo se
--      registraron, su último ingreso y con qué está activo cada uno: Pase Mágico,
--      Pase Destello, Pack de libros, prueba gratis o el código de acceso que canjeó.
--   2. Cuando una persona con cuenta canjea un código, el código queda UNIDO a su correo.
--      Si vuelve a entrar en otro celular, en otro navegador o después de borrar el
--      historial, el código se le activa solo y NO gasta otro dispositivo.
--      Así una misma persona ya no puede agotar los usos de su código entrando muchas veces.
--   3. En /admin → «Códigos» ves qué correo usa cada código.
-- =====================================================================

-- Qué códigos usa cada cuenta (nadie lo lee desde la web; el panel lo lee con es_admin()).
create table if not exists public.codigos_cuenta (
  codigo text not null references public.codigos_acceso (codigo) on update cascade on delete cascade,
  email  text not null,
  creado timestamptz not null default now(),
  primary key (codigo, email)
);
create index if not exists codigos_cuenta_email on public.codigos_cuenta (email);
alter table public.codigos_cuenta enable row level security;
revoke all on public.codigos_cuenta from anon, authenticated;
grant select on public.codigos_cuenta to authenticated;
drop policy if exists codigos_cuenta_admin on public.codigos_cuenta;
create policy codigos_cuenta_admin on public.codigos_cuenta for select to authenticated using (public.es_admin());

-- Canjear un código. Con cuenta: si ese código ya es de esta cuenta, no gasta otro uso.
create or replace function public.canjear_codigo(p_codigo text)
returns smallint language plpgsql security definer set search_path = public, auth as $$
declare
  v_tipo   smallint;
  v_ip     text := public.ip_cliente();
  v_codigo text := upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'));
  v_email  text := public.correo_actual();
begin
  if v_ip is not null and (select count(*) from public.intentos_codigo
                            where ip = v_ip and creado > now() - interval '15 minutes') >= 8 then
    raise exception 'demasiados_intentos';
  end if;
  if (select count(*) from public.intentos_codigo where creado > now() - interval '1 minute') >= 300 then
    raise exception 'demasiados_intentos';
  end if;

  -- Ya unido a esta cuenta: se activa sin gastar usos.
  if v_email is not null then
    select c.tipo into v_tipo from public.codigos_acceso c
      join public.codigos_cuenta k on k.codigo = c.codigo and k.email = v_email
     where c.codigo = v_codigo and c.activo;
    if v_tipo is not null then return v_tipo; end if;
  end if;

  update public.codigos_acceso
     set usos = usos + 1, ultimo_uso = now()
   where codigo = v_codigo and activo and usos < max_usos
  returning tipo into v_tipo;

  if v_tipo is null then
    insert into public.intentos_codigo (ip) values (coalesce(v_ip, 'desconocida'));
    if random() < 0.02 then
      delete from public.intentos_codigo where creado < now() - interval '1 day';
    end if;
  elsif v_email is not null then
    insert into public.codigos_cuenta (codigo, email) values (v_codigo, v_email) on conflict do nothing;
  end if;
  return v_tipo;
end $$;
revoke all on function public.canjear_codigo(text) from public;
grant execute on function public.canjear_codigo(text) to anon, authenticated;

-- Al entrar con la cuenta: une a la cuenta los códigos que este dispositivo ya tenía (sin gastar usos)
-- y devuelve TODOS los códigos activos de la cuenta, para activarlos en este dispositivo.
-- Respuesta: [{"codigo":"ABC123","tipo":2}, ...]
create or replace function public.sincronizar_codigos(p_codigos text[] default '{}')
returns json language plpgsql security definer set search_path = public, auth as $$
declare
  v_email text := public.correo_actual();
  v_ip    text := public.ip_cliente();
  v_c     text;
begin
  if v_email is null then return '[]'::json; end if;
  if coalesce(array_length(p_codigos, 1), 0) > 10 then raise exception 'demasiados_codigos'; end if;
  if v_ip is not null and (select count(*) from public.intentos_codigo
                            where ip = v_ip and creado > now() - interval '15 minutes') >= 8 then
    raise exception 'demasiados_intentos';
  end if;
  foreach v_c in array coalesce(p_codigos, '{}') loop
    v_c := upper(regexp_replace(coalesce(v_c, ''), '[^A-Za-z0-9]', '', 'g'));
    if exists (select 1 from public.codigos_acceso where codigo = v_c and activo) then
      insert into public.codigos_cuenta (codigo, email) values (v_c, v_email) on conflict do nothing;
    elsif v_c <> '' then
      insert into public.intentos_codigo (ip) values (coalesce(v_ip, 'desconocida'));
    end if;
  end loop;
  return coalesce((select json_agg(json_build_object('codigo', c.codigo, 'tipo', c.tipo) order by k.creado)
                     from public.codigos_cuenta k join public.codigos_acceso c on c.codigo = k.codigo
                    where k.email = v_email and c.activo), '[]'::json);
end $$;
revoke all on function public.sincronizar_codigos(text[]) from public;
grant execute on function public.sincronizar_codigos(text[]) to authenticated;

-- Panel privado: todas las cuentas registradas y con qué está activa cada una (solo administradores).
create or replace function public.admin_cuentas(p_buscar text default '', p_limite int default 300, p_desde int default 0)
returns json language plpgsql stable security definer set search_path = public, auth as $$
declare v_q text := lower(btrim(coalesce(p_buscar, '')));
begin
  if not public.es_admin() then raise exception 'solo_admin'; end if;
  return json_build_object(
    'total', (select count(*) from auth.users),
    'filas', coalesce((select json_agg(r) from (
      select u.cuenta as email,
             u.created_at as creado,
             u.last_sign_in_at as ultimo_ingreso,
             exists (select 1 from public.admins a where a.user_id = u.id) as admin,
             (select p.vence from public.pases p where p.email = u.cuenta) as pase_vence,
             (select json_build_object('vence', d.vence, 'operacion', d.operacion, 'estado', d.estado)
                from public.pases_destello d
               where d.email = u.cuenta and d.plan = 'destello' and d.estado <> 'anulado' and d.vence > now()
               order by d.vence desc limit 1) as destello,
             exists (select 1 from public.pases_destello d where d.email = u.cuenta and d.plan = 'colorear'
                        and d.estado <> 'anulado' and d.vence > now()) as pack,
             exists (select 1 from public.pases_destello d where d.email = u.cuenta and d.estado = 'anulado') as bloqueado,
             coalesce((select json_agg(json_build_object('codigo', c.codigo, 'tipo', c.tipo, 'activo', c.activo,
                                                         'usos', c.usos, 'max_usos', c.max_usos) order by k.creado)
                         from public.codigos_cuenta k join public.codigos_acceso c on c.codigo = k.codigo
                        where k.email = u.cuenta), '[]'::json) as codigos
        from (select x.*, coalesce(nullif(lower(btrim(x.email)), ''),
                                   case when coalesce(btrim(x.phone), '') <> '' then '+' || regexp_replace(x.phone, '\D', '', 'g') end) as cuenta
                from auth.users x) u
       where v_q = '' or u.cuenta like '%' || v_q || '%'
          or exists (select 1 from public.codigos_cuenta k where k.email = u.cuenta and lower(k.codigo) like '%' || v_q || '%')
       order by u.created_at desc
       limit least(greatest(coalesce(p_limite, 300), 1), 1000) offset greatest(coalesce(p_desde, 0), 0)
    ) r), '[]'::json)
  );
end $$;
revoke all on function public.admin_cuentas(text, int, int) from public;
grant execute on function public.admin_cuentas(text, int, int) to authenticated;

-- Comprobación: debe mostrar cuentas_ok = true.
select to_regprocedure('public.admin_cuentas(text,integer,integer)') is not null
   and to_regprocedure('public.sincronizar_codigos(text[])') is not null
   and to_regclass('public.codigos_cuenta') is not null as cuentas_ok;
