-- =====================================================================
-- Entrar con número de celular (código por SMS), además del correo.
-- Ejecútalo UNA vez en Supabase → SQL Editor → New query → Run,
-- DESPUÉS de actualizacion-pase-destello.sql.
--
-- Cómo funciona:
--   · Quien entra con su correo sigue igual: su cuenta es su correo.
--   · Quien entra con su celular tiene como cuenta su número con código de país, por ejemplo +51917823560.
--     Tiene lo mismo: 5 horas de prueba, 1 libro y 1 cuento gratis, el reto del quiz y el Pase Destello.
--   · En /admin → «Pases» puedes activar el Pase Mágico Anual con un correo o con un celular (+51…).
--   · Para que lleguen los SMS hay que activar «Phone» en Supabase → Authentication → Sign In / Providers
--     con un proveedor de SMS (Twilio, Vonage, MessageBird o Textlocal). Cada SMS lo cobra ese proveedor.
-- =====================================================================

-- Cuenta de la persona que llama: su correo o, si entró con celular, +número (null si no entró).
create or replace function public.correo_actual()
returns text language sql stable security definer set search_path = public, auth as $$
  select coalesce(nullif(lower(btrim(u.email)), ''),
                  case when coalesce(btrim(u.phone), '') <> '' then '+' || regexp_replace(u.phone, '\D', '', 'g') end)
    from auth.users u where u.id = auth.uid();
$$;

create or replace function public.mi_acceso()
returns json language sql stable security definer set search_path = public, auth as $$
  with yo as (select u.id, public.correo_actual() as correo, u.created_at from auth.users u where u.id = auth.uid()),
  d as (
    select p.* from public.pases_destello p, yo
     where p.email = yo.correo and p.estado <> 'anulado' and p.vence > now()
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

-- La lista de Pases Mágicos acepta correos y celulares (+ y de 8 a 15 números).
alter table public.pases drop constraint if exists pases_email_check;
alter table public.pases drop constraint if exists pases_cuenta_check;
alter table public.pases add constraint pases_cuenta_check
  check (email = lower(email) and (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or email ~ '^\+[0-9]{8,15}$'));

-- Activa o renueva un Pase Mágico con un correo o un celular.
-- Un celular sin código de país de 9 números que empieza con 9 se toma como de Perú (+51).
create or replace function public.activar_pase(
  p_email text, p_meses integer default 12, p_monto text default '', p_metodo text default '', p_nota text default '')
returns public.pases language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_meses integer := greatest(1, least(coalesce(p_meses, 12), 60));
  r public.pases;
begin
  if not public.es_admin() then raise exception 'Solo el administrador puede activar pases.'; end if;
  if position('@' in v_email) = 0 then
    v_email := regexp_replace(v_email, '\D', '', 'g');
    if v_email ~ '^9[0-9]{8}$' then v_email := '51' || v_email; end if;
    v_email := '+' || v_email;
    if v_email !~ '^\+[0-9]{8,15}$' then raise exception 'Celular no válido. Escríbelo con código de país, por ejemplo +51917823560.'; end if;
  elsif v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Correo no válido.';
  end if;
  insert into public.pases as p (email, vence, monto, metodo, nota)
       values (v_email, now() + make_interval(months => v_meses), left(coalesce(p_monto, ''), 40), left(coalesce(p_metodo, ''), 40), left(coalesce(p_nota, ''), 200))
  on conflict (email) do update
     set vence = greatest(p.vence, now()) + make_interval(months => v_meses),
         monto = excluded.monto, metodo = excluded.metodo,
         nota = case when excluded.nota = '' then p.nota else excluded.nota end,
         actualizado_en = now()
  returning * into r;
  return r;
end $$;

revoke all on function public.correo_actual() from public;
revoke all on function public.mi_acceso() from public;
revoke all on function public.activar_pase(text, integer, text, text, text) from public;
grant execute on function public.mi_acceso() to authenticated;
grant execute on function public.activar_pase(text, integer, text, text, text) to authenticated;

-- Comprobación: debe devolver celular_ok = true.
select exists (select 1 from pg_constraint where conname = 'pases_cuenta_check') as celular_ok;
