-- =====================================================================
-- Pase Mágico Anual: acceso por correo electrónico.
-- Ejecútalo UNA vez en Supabase → SQL Editor → New query → Run.
-- Necesita que ya hayas ejecutado esquema.sql (usa public.admins y public.es_admin()).
--
-- Cómo funciona:
--   · El cliente entra en la web con su correo y un código de 6 números (Supabase Auth).
--   · Su prueba de 2 horas empieza cuando se registra por primera vez (auth.users.created_at).
--   · Cuando paga, tú activas su correo en /admin → pestaña «Pases» y tiene 12 meses de acceso.
--   · Los administradores (tabla admins) tienen acceso total sin vencimiento.
-- =====================================================================

create table if not exists public.pases (
  email          text primary key check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  vence          timestamptz not null,
  plan           text not null default 'Pase Mágico Anual',
  monto          text not null default '',
  metodo         text not null default '',
  nota           text not null default '',
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

alter table public.pases enable row level security;

-- Solo el administrador lee y cambia la lista de pases.
drop policy if exists "admin gestiona pases" on public.pases;
create policy "admin gestiona pases" on public.pases for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- Lo que la web necesita saber de la persona que entró (y nada de los demás).
create or replace function public.mi_acceso()
returns json language sql stable security definer set search_path = public, auth as $$
  select json_build_object(
    'email',  u.email,
    'creado', u.created_at,
    'admin',  exists (select 1 from public.admins a where a.user_id = u.id),
    'vence',  (select p.vence from public.pases p where p.email = lower(u.email)),
    'ahora',  now()
  )
  from auth.users u
  where u.id = auth.uid();
$$;

-- Activa o renueva un pase. Si el pase sigue vigente, suma los meses al vencimiento actual.
create or replace function public.activar_pase(
  p_email text, p_meses integer default 12, p_monto text default '', p_metodo text default '', p_nota text default '')
returns public.pases language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_meses integer := greatest(1, least(coalesce(p_meses, 12), 60));
  r public.pases;
begin
  if not public.es_admin() then raise exception 'Solo el administrador puede activar pases.'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Correo no válido.'; end if;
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

revoke all on function public.mi_acceso() from public;
revoke all on function public.activar_pase(text, integer, text, text, text) from public;
grant execute on function public.mi_acceso() to authenticated;
grant execute on function public.activar_pase(text, integer, text, text, text) to authenticated;
