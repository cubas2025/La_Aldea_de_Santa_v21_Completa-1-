-- =====================================================================
-- Pack de los 30 libros para colorear (S/ 5 · US$ 2.99 · 2,99 €).
-- Ejecútalo UNA vez en Supabase → SQL Editor → New query → Run,
-- DESPUÉS de actualizacion-pase-destello.sql y actualizacion-celular.sql.
--
-- Cómo funciona:
--   · El cliente paga, envía su captura y escribe su número de operación (igual que el Pase Destello).
--     El Pack se activa al instante y es PARA SIEMPRE en su cuenta: descarga los 30 libros cuantas veces quiera.
--   · Tú lo revisas en /admin → «Destello» (sale como «🖍️ Pack 30 libros»). Si el número no existe, lo anulas.
--   · Sin pack: 1 libro gratis por cuenta (o 5 con el Pase Destello).
-- =====================================================================

-- Cada compra dice qué se compró: el Pase Destello (24 horas) o el Pack de libros (para siempre).
alter table public.pases_destello add column if not exists plan text not null default 'destello';
alter table public.pases_destello drop constraint if exists pases_destello_plan_check;
alter table public.pases_destello add constraint pases_destello_plan_check check (plan in ('destello','colorear'));

-- Las descargas con el pack también se cuentan (para tus estadísticas).
alter table public.descargas drop constraint if exists descargas_via_check;
alter table public.descargas add constraint descargas_via_check check (via in ('gratis','reto','destello','pack'));

create or replace function public.mi_acceso()
returns json language sql stable security definer set search_path = public, auth as $$
  with yo as (select u.id, public.correo_actual() as correo, u.created_at from auth.users u where u.id = auth.uid()),
  d as (
    select p.* from public.pases_destello p, yo
     where p.email = yo.correo and p.plan = 'destello' and p.estado <> 'anulado' and p.vence > now()
     order by p.vence desc limit 1
  )
  select json_build_object(
    'email',  yo.correo,
    'creado', yo.created_at,
    'admin',  exists (select 1 from public.admins a where a.user_id = yo.id),
    'vence',  (select p.vence from public.pases p where p.email = yo.correo),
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
  from yo;
$$;

-- El cliente activa lo que compró con el número de operación de su pago. p_plan: destello | colorear.
create or replace function public.activar_compra(p_operacion text, p_metodo text, p_monto text default '', p_pais text default '', p_plan text default 'destello')
returns json language plpgsql security definer set search_path = public as $$
declare
  v_email text := public.correo_actual();
  v_op text := regexp_replace(btrim(coalesce(p_operacion, '')), '\s+', '', 'g');
  v_metodo text := lower(btrim(coalesce(p_metodo, '')));
  v_plan text := lower(btrim(coalesce(p_plan, 'destello')));
  v_activo public.pases_destello;
  r public.pases_destello;
begin
  if v_email is null then raise exception 'Entra con tu correo para activar tu compra.'; end if;
  if v_plan not in ('destello','colorear') then raise exception 'Elige qué compraste.'; end if;
  if v_op !~ '^[A-Za-z0-9-]{4,40}$' then raise exception 'Escribe el número de operación tal como sale en tu comprobante (solo letras y números).'; end if;
  if v_metodo not in ('yape','plin','binance','paypal','airtm','takenos','otro') then raise exception 'Elige cómo pagaste.'; end if;
  if exists (select 1 from public.pases_destello p where p.email = v_email and p.estado = 'anulado') then
    raise exception 'No pudimos verificar un pago anterior de este correo. Escríbenos por WhatsApp con tu comprobante y lo activamos.';
  end if;
  select * into v_activo from public.pases_destello p
   where p.email = v_email and p.plan = v_plan and p.estado <> 'anulado' and p.vence > now() order by p.vence desc limit 1;
  if found then
    if v_plan = 'colorear' then raise exception 'Ya tienes el Pack de los 30 libros para colorear. ¡Descárgalos cuando quieras!'; end if;
    raise exception 'Ya tienes un Pase Destello activo hasta las % (hora de Lima).', to_char(v_activo.vence at time zone 'America/Lima', 'HH24:MI "del" DD/MM');
  end if;
  if (select count(*) from public.pases_destello p where p.email = v_email and p.creado_en > now() - interval '24 hours') >= 3 then
    raise exception 'Demasiados intentos hoy. Escríbenos por WhatsApp con tu comprobante.';
  end if;
  begin
    insert into public.pases_destello (email, operacion, metodo, monto, pais, plan, vence)
         values (v_email, v_op, v_metodo, left(coalesce(p_monto, ''), 20), left(coalesce(p_pais, ''), 40), v_plan,
                 case when v_plan = 'colorear' then now() + interval '100 years' else now() + interval '24 hours' end)
      returning * into r;
  exception when unique_violation then
    raise exception 'Ese número de operación ya se usó. Si es un error, escríbenos por WhatsApp con tu comprobante.';
  end;
  return json_build_object('id', r.id, 'plan', r.plan, 'inicio', r.inicio, 'vence', r.vence);
end $$;

-- El Pase Destello sigue funcionando igual (ahora pasa por activar_compra).
create or replace function public.activar_destello(p_operacion text, p_metodo text, p_monto text default '', p_pais text default '')
returns json language sql security definer set search_path = public as $$
  select public.activar_compra(p_operacion, p_metodo, p_monto, p_pais, 'destello');
$$;

-- Gasta una descarga. p_reto = true cuando el cliente acaba de ganar el reto del quiz (solo videos).
-- Devuelve {ok, via, motivo}. via: pase | pack | destello | gratis | reto.
create or replace function public.usar_descarga(p_tipo text, p_reto boolean default false)
returns json language plpgsql security definer set search_path = public, auth as $$
declare
  v_email text := public.correo_actual();
  v_tipo text := lower(coalesce(p_tipo, ''));
  d public.pases_destello;
  n integer;
begin
  if v_email is null then return json_build_object('ok', false, 'motivo', 'sin_cuenta'); end if;
  if v_tipo not in ('video','colorear','cuento') then return json_build_object('ok', false, 'motivo', 'tipo'); end if;
  -- Pase anual o administrador: sin límite.
  if exists (select 1 from public.admins a where a.user_id = auth.uid())
     or exists (select 1 from public.pases p where p.email = v_email and p.vence > now()) then
    return json_build_object('ok', true, 'via', 'pase');
  end if;
  -- Un solo pedido a la vez por correo (evita gastar de más con dos clics seguidos).
  perform pg_advisory_xact_lock(hashtext('descargas:' || v_email));
  -- Pack de los 30 libros: libros para colorear sin límite.
  if v_tipo = 'colorear' and exists (select 1 from public.pases_destello p where p.email = v_email and p.plan = 'colorear'
                                        and p.estado <> 'anulado' and p.vence > now()) then
    insert into public.descargas (email, tipo, via) values (v_email, 'colorear', 'pack');
    return json_build_object('ok', true, 'via', 'pack');
  end if;
  -- Pase Destello vigente.
  select * into d from public.pases_destello p
   where p.email = v_email and p.plan = 'destello' and p.estado <> 'anulado' and p.vence > now() order by p.vence desc limit 1;
  if found then
    select count(*) into n from public.descargas x where x.destello_id = d.id and x.tipo = v_tipo;
    if n < public.limite_destello(v_tipo) then
      insert into public.descargas (email, tipo, via, destello_id) values (v_email, v_tipo, 'destello', d.id);
      return json_build_object('ok', true, 'via', 'destello', 'usadas', n + 1, 'limite', public.limite_destello(v_tipo));
    end if;
  end if;
  -- Gratis una vez: 1 libro para colorear y 1 cuento.
  if v_tipo in ('colorear','cuento') then
    select count(*) into n from public.descargas x where x.email = v_email and x.via = 'gratis' and x.tipo = v_tipo;
    if n < 1 then
      insert into public.descargas (email, tipo, via) values (v_email, v_tipo, 'gratis');
      return json_build_object('ok', true, 'via', 'gratis');
    end if;
  end if;
  -- Video ganado con el reto: 3 en total por correo.
  if v_tipo = 'video' and coalesce(p_reto, false) then
    select count(*) into n from public.descargas x where x.email = v_email and x.via = 'reto';
    if n < 3 then
      insert into public.descargas (email, tipo, via) values (v_email, 'video', 'reto');
      return json_build_object('ok', true, 'via', 'reto', 'usadas', n + 1, 'limite', 3);
    end if;
    return json_build_object('ok', false, 'motivo', 'reto_limite');
  end if;
  return json_build_object('ok', false, 'motivo', case when d.id is not null then 'destello_agotado' else 'sin_credito' end);
end $$;

-- Administrador: marcar como revisado o anular una compra. Si anulaste una por error y la vuelves a marcar
-- como buena: el Pase Destello recibe 24 horas nuevas; el Pack vuelve a ser para siempre.
create or replace function public.revisar_destello(p_id bigint, p_estado text)
returns public.pases_destello language plpgsql security definer set search_path = public as $$
declare r public.pases_destello;
begin
  if not public.es_admin() then raise exception 'Solo el administrador puede revisar pases.'; end if;
  if p_estado not in ('activo','revisado','anulado') then raise exception 'Estado no válido.'; end if;
  update public.pases_destello
     set estado = p_estado,
         vence = case when p_estado = 'anulado' then least(vence, now())
                      when estado = 'anulado' then now() + case when plan = 'colorear' then interval '100 years' else interval '24 hours' end
                      else vence end
   where id = p_id returning * into r;
  if not found then raise exception 'No existe ese pase.'; end if;
  return r;
end $$;

revoke all on function public.mi_acceso() from public;
revoke all on function public.activar_compra(text, text, text, text, text) from public;
revoke all on function public.activar_destello(text, text, text, text) from public;
revoke all on function public.usar_descarga(text, boolean) from public;
revoke all on function public.revisar_destello(bigint, text) from public;
grant execute on function public.mi_acceso() to authenticated;
grant execute on function public.activar_compra(text, text, text, text, text) to authenticated;
grant execute on function public.activar_destello(text, text, text, text) to authenticated;
grant execute on function public.usar_descarga(text, boolean) to authenticated;
grant execute on function public.revisar_destello(bigint, text) to authenticated;

-- Comprobación: debe devolver pack_ok = true.
select (to_regprocedure('public.activar_compra(text, text, text, text, text)') is not null) as pack_ok;
