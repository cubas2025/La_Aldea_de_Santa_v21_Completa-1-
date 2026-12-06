-- =====================================================================
-- Pase Destello (S/ 2 · US$ 1.50) y conteo de descargas por correo.
-- Ejecútalo UNA vez en Supabase → SQL Editor → New query → Run,
-- DESPUÉS de actualizacion-pase-magico.sql (usa public.pases, public.admins y public.es_admin()).
--
-- Cómo funciona:
--   · El cliente paga S/ 2 (Yape/Plin) o US$ 1.50 (Binance, PayPal, Airtm, Takenos) y escribe en la web
--     el número de operación. La web le activa el Pase Destello EN EL ACTO: 24 horas de en vivos y
--     hasta 5 videos, 5 libros para colorear y 1 cuento personalizado para descargar.
--   · Tú revisas en /admin → «Destello» que cada número de operación esté en tu Yape/Binance/PayPal.
--     Si alguno es falso, lo anulas: el pase se corta y ese correo ya no puede activar otro solo.
--   · Gratis, con su correo: 1 libro para colorear y 1 cuento (una vez), y hasta 3 descargas cada
--     24 horas del video «El primer destello» ganando el reto del quiz (6 de 10 o más).
--   · Pase Mágico Anual y administradores: descargas sin límite (no se cuentan).
-- =====================================================================

create table if not exists public.pases_destello (
  id         bigint generated always as identity primary key,
  email      text not null check (email = lower(email)),
  operacion  text not null check (operacion ~ '^[A-Za-z0-9-]{4,40}$'),
  metodo     text not null check (metodo in ('yape','plin','binance','paypal','airtm','takenos','otro')),
  monto      text not null default '',
  pais       text not null default '',
  inicio     timestamptz not null default now(),
  vence      timestamptz not null default now() + interval '24 hours',
  estado     text not null default 'activo' check (estado in ('activo','revisado','anulado')),
  creado_en  timestamptz not null default now()
);
-- Un número de operación solo se puede usar una vez por método de pago.
create unique index if not exists pases_destello_operacion_unica on public.pases_destello (metodo, upper(operacion));
create index if not exists pases_destello_email on public.pases_destello (email, vence desc);

create table if not exists public.descargas (
  id          bigint generated always as identity primary key,
  email       text not null check (email = lower(email)),
  tipo        text not null check (tipo in ('video','colorear','cuento')),
  via         text not null check (via in ('gratis','reto','destello')),
  destello_id bigint references public.pases_destello(id) on delete set null,
  creado_en   timestamptz not null default now()
);
create index if not exists descargas_email on public.descargas (email, creado_en desc);

alter table public.pases_destello enable row level security;
alter table public.descargas enable row level security;

-- Solo el administrador ve y cambia estas listas directamente. Los clientes usan las funciones de abajo.
drop policy if exists "admin gestiona destello" on public.pases_destello;
create policy "admin gestiona destello" on public.pases_destello for all to authenticated
  using (public.es_admin()) with check (public.es_admin());
drop policy if exists "admin ve descargas" on public.descargas;
create policy "admin ve descargas" on public.descargas for select to authenticated using (public.es_admin());

-- Límites (cámbialos aquí si algún día quieres otros).
create or replace function public.limite_destello(p_tipo text)
returns integer language sql immutable as $$
  select case p_tipo when 'video' then 5 when 'colorear' then 5 when 'cuento' then 1 else 0 end;
$$;

-- Correo de la persona que llama (null si no entró).
create or replace function public.correo_actual()
returns text language sql stable security definer set search_path = public, auth as $$
  select lower(u.email) from auth.users u where u.id = auth.uid();
$$;

-- Lo que la web necesita saber de la persona que entró: pase anual, Pase Destello y descargas usadas.
create or replace function public.mi_acceso()
returns json language sql stable security definer set search_path = public, auth as $$
  with yo as (select u.id, u.email, lower(u.email) as correo, u.created_at from auth.users u where u.id = auth.uid()),
  d as (
    select p.* from public.pases_destello p, yo
     where p.email = yo.correo and p.estado <> 'anulado' and p.vence > now()
     order by p.vence desc limit 1
  )
  select json_build_object(
    'email',  yo.email,
    'creado', yo.created_at,
    'admin',  exists (select 1 from public.admins a where a.user_id = yo.id),
    'vence',  (select p.vence from public.pases p where p.email = yo.correo),
    'destello', (select json_build_object(
        'inicio', d.inicio, 'vence', d.vence,
        'video',    (select count(*) from public.descargas x where x.destello_id = d.id and x.tipo = 'video'),
        'colorear', (select count(*) from public.descargas x where x.destello_id = d.id and x.tipo = 'colorear'),
        'cuento',   (select count(*) from public.descargas x where x.destello_id = d.id and x.tipo = 'cuento')
      ) from d),
    'bloqueado', exists (select 1 from public.pases_destello p where p.email = yo.correo and p.estado = 'anulado'),
    'gratis', json_build_object(
        'colorear', (select count(*) from public.descargas x where x.email = yo.correo and x.via = 'gratis' and x.tipo = 'colorear'),
        'cuento',   (select count(*) from public.descargas x where x.email = yo.correo and x.via = 'gratis' and x.tipo = 'cuento'),
        'reto',     (select count(*) from public.descargas x where x.email = yo.correo and x.via = 'reto' and x.creado_en > now() - interval '24 hours')
      ),
    'ahora',  now()
  )
  from yo;
$$;

-- El cliente activa su Pase Destello con el número de operación de su pago.
create or replace function public.activar_destello(p_operacion text, p_metodo text, p_monto text default '', p_pais text default '')
returns json language plpgsql security definer set search_path = public as $$
declare
  v_email text := public.correo_actual();
  v_op text := regexp_replace(btrim(coalesce(p_operacion, '')), '\s+', '', 'g');
  v_metodo text := lower(btrim(coalesce(p_metodo, '')));
  v_activo public.pases_destello;
  r public.pases_destello;
begin
  if v_email is null then raise exception 'Entra con tu correo para activar tu Pase Destello.'; end if;
  if v_op !~ '^[A-Za-z0-9-]{4,40}$' then raise exception 'Escribe el número de operación tal como sale en tu comprobante (solo letras y números).'; end if;
  if v_metodo not in ('yape','plin','binance','paypal','airtm','takenos','otro') then raise exception 'Elige cómo pagaste.'; end if;
  if exists (select 1 from public.pases_destello p where p.email = v_email and p.estado = 'anulado') then
    raise exception 'No pudimos verificar un pago anterior de este correo. Escríbenos por WhatsApp con tu comprobante y lo activamos.';
  end if;
  select * into v_activo from public.pases_destello p
   where p.email = v_email and p.estado <> 'anulado' and p.vence > now() order by p.vence desc limit 1;
  if found then raise exception 'Ya tienes un Pase Destello activo hasta las % (hora de Lima).', to_char(v_activo.vence at time zone 'America/Lima', 'HH24:MI "del" DD/MM'); end if;
  if (select count(*) from public.pases_destello p where p.email = v_email and p.creado_en > now() - interval '24 hours') >= 3 then
    raise exception 'Demasiados intentos hoy. Escríbenos por WhatsApp con tu comprobante.';
  end if;
  begin
    insert into public.pases_destello (email, operacion, metodo, monto, pais)
         values (v_email, v_op, v_metodo, left(coalesce(p_monto, ''), 20), left(coalesce(p_pais, ''), 40))
      returning * into r;
  exception when unique_violation then
    raise exception 'Ese número de operación ya se usó. Si es un error, escríbenos por WhatsApp con tu comprobante.';
  end;
  return json_build_object('id', r.id, 'inicio', r.inicio, 'vence', r.vence);
end $$;

-- Gasta una descarga. p_reto = true cuando el cliente acaba de ganar el reto del quiz (solo videos).
-- Devuelve {ok, via, motivo}. via: pase | destello | gratis | reto.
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
  -- Pase Destello vigente.
  select * into d from public.pases_destello p
   where p.email = v_email and p.estado <> 'anulado' and p.vence > now() order by p.vence desc limit 1;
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
  -- Video ganado con el reto: hasta 3 cada 24 horas.
  if v_tipo = 'video' and coalesce(p_reto, false) then
    select count(*) into n from public.descargas x where x.email = v_email and x.via = 'reto' and x.creado_en > now() - interval '24 hours';
    if n < 3 then
      insert into public.descargas (email, tipo, via) values (v_email, 'video', 'reto');
      return json_build_object('ok', true, 'via', 'reto', 'usadas', n + 1, 'limite', 3);
    end if;
    return json_build_object('ok', false, 'motivo', 'reto_limite');
  end if;
  return json_build_object('ok', false, 'motivo', case when d.id is not null then 'destello_agotado' else 'sin_credito' end);
end $$;

-- Administrador: marcar como revisado o anular un Pase Destello.
-- Si anulaste uno por error y lo vuelves a marcar como bueno, recibe 24 horas nuevas desde ese momento.
create or replace function public.revisar_destello(p_id bigint, p_estado text)
returns public.pases_destello language plpgsql security definer set search_path = public as $$
declare r public.pases_destello;
begin
  if not public.es_admin() then raise exception 'Solo el administrador puede revisar pases.'; end if;
  if p_estado not in ('activo','revisado','anulado') then raise exception 'Estado no válido.'; end if;
  update public.pases_destello
     set estado = p_estado,
         vence = case when p_estado = 'anulado' then least(vence, now())
                      when estado = 'anulado' then now() + interval '24 hours'
                      else vence end
   where id = p_id returning * into r;
  if not found then raise exception 'No existe ese pase.'; end if;
  return r;
end $$;

revoke all on function public.correo_actual() from public;
revoke all on function public.mi_acceso() from public;
revoke all on function public.activar_destello(text, text, text, text) from public;
revoke all on function public.usar_descarga(text, boolean) from public;
revoke all on function public.revisar_destello(bigint, text) from public;
grant execute on function public.mi_acceso() to authenticated;
grant execute on function public.activar_destello(text, text, text, text) to authenticated;
grant execute on function public.usar_descarga(text, boolean) to authenticated;
grant execute on function public.revisar_destello(bigint, text) to authenticated;

-- Comprobación: debe devolver destello_ok = true.
select (to_regclass('public.pases_destello') is not null
        and to_regclass('public.descargas') is not null
        and to_regprocedure('public.usar_descarga(text, boolean)') is not null) as destello_ok;
