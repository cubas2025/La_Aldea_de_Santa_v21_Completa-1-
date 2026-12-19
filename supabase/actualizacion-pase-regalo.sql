-- =====================================================================
-- Actualización: el «Pase Mágico de regalo · de por vida» queda en la CUENTA (correo).
--
-- Antes, el pase de regalo solo se activaba si la persona abría el enlace ?pase=CÓDIGO
-- con su correo ya iniciado. Si entraba solo con su correo, la web le daba la prueba
-- de 5 horas y, al terminar, la bloqueaba.
--
-- Ahora:
--   1. El creador escribe el correo de quien recibe el pase (Panel del creador → 🎁).
--      El pase queda unido a ese correo al instante: basta con que entre con ese correo.
--   2. mi_acceso() devuelve el pase de regalo como pase sin vencimiento («regalo»: true),
--      así no hay prueba de 5 horas ni candado en ningún dispositivo.
--
-- Ejecútalo una vez en Supabase → SQL Editor → New query → Run.
-- Al final debe salir pase_regalo_ok = true.
-- =====================================================================

-- (por si no se ejecutó la actualización del pack de colorear)
alter table public.pases_destello add column if not exists plan text not null default 'destello';

-- ¿Este correo tiene un pase de regalo activo?
create or replace function public.tiene_pase_regalo(p_email text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.codigos_cuenta k
      join public.codigos_acceso c on c.codigo = k.codigo
     where k.email = lower(btrim(coalesce(p_email, '')))
       and c.activo
       and c.paquete = 'Pase Mágico de regalo · de por vida'
  );
$$;
revoke all on function public.tiene_pase_regalo(text) from public;

-- Estado de la cuenta (igual que antes, más el pase de regalo).
create or replace function public.mi_acceso()
returns json language sql stable security definer set search_path = public, auth as $$
  with yo as (select u.id, public.correo_actual() as correo, u.created_at from auth.users u where u.id = auth.uid()),
  d as (
    select p.* from public.pases_destello p, yo
     where p.email = yo.correo and p.plan = 'destello' and p.estado <> 'anulado' and p.vence > now()
     order by p.vence desc limit 1
  ),
  r as (select public.tiene_pase_regalo(yo.correo) as regalo from yo)
  select json_build_object(
    'email',  yo.correo,
    'creado', yo.created_at,
    'admin',  exists (select 1 from public.admins a where a.user_id = yo.id),
    'regalo', r.regalo,
    'vence',  case when r.regalo then '2999-12-31T00:00:00Z'::timestamptz
                   else (select p.vence from public.pases p where p.email = yo.correo) end,
    'destello', (select json_build_object(
        'inicio', d.inicio, 'vence', d.vence,
        'video',    (select count(*) from public.descargas x where x.destello_id = d.id and x.tipo = 'video'),
        'colorear', (select count(*) from public.descargas x where x.destello_id = d.id and x.tipo = 'colorear'),
        'cuento',   (select count(*) from public.descargas x where x.destello_id = d.id and x.tipo = 'cuento')
      ) from d),
    'pack_colorear', exists (select 1 from public.pases_destello p where p.email = yo.correo and p.plan = 'colorear'
                                and p.estado <> 'anulado' and p.vence > now()),
    'bloqueado', exists (select 1 from public.pases_destello p where p.email = yo.correo and p.estado = 'anulado'),
    'gratis', json_build_object(
        'colorear', (select count(*) from public.descargas x where x.email = yo.correo and x.via = 'gratis' and x.tipo = 'colorear'),
        'cuento',   (select count(*) from public.descargas x where x.email = yo.correo and x.via = 'gratis' and x.tipo = 'cuento'),
        'reto',     (select count(*) from public.descargas x where x.email = yo.correo and x.via = 'reto')
      ),
    'ahora',  now()
  )
  from yo, r;
$$;
revoke all on function public.mi_acceso() from public;
grant execute on function public.mi_acceso() to authenticated;

-- Solo el creador: une un pase de regalo a un correo (o lo quita con p_quitar = true).
create or replace function public.regalo_vincular(p_codigo text, p_email text, p_quitar boolean default false)
returns json language plpgsql security definer set search_path = public, auth as $$
declare
  v_codigo text := upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'));
  v_email  text := lower(btrim(coalesce(p_email, '')));
begin
  if not public.es_admin() then raise exception 'solo_admin'; end if;
  if not exists (select 1 from public.codigos_acceso
                  where codigo = v_codigo and paquete = 'Pase Mágico de regalo · de por vida') then
    raise exception 'codigo_no_es_regalo';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'correo_no_valido'; end if;
  if p_quitar then
    delete from public.codigos_cuenta where codigo = v_codigo and email = v_email;
  else
    insert into public.codigos_cuenta (codigo, email) values (v_codigo, v_email) on conflict do nothing;
  end if;
  return coalesce((select json_agg(k.email order by k.creado) from public.codigos_cuenta k where k.codigo = v_codigo), '[]'::json);
end $$;
revoke all on function public.regalo_vincular(text, text, boolean) from public;
grant execute on function public.regalo_vincular(text, text, boolean) to authenticated;

-- Comprobación: debe devolver pase_regalo_ok = true.
select (to_regprocedure('public.regalo_vincular(text, text, boolean)') is not null
        and to_regprocedure('public.tiene_pase_regalo(text)') is not null) as pase_regalo_ok;
