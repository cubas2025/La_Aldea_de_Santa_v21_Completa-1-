-- =====================================================================
-- Actualización: «👀 Conectados al en vivo» (cuántas personas ven la Programación y quiénes).
-- Supabase → SQL Editor → New query → pega este archivo → Run.
-- Se puede ejecutar más de una vez. Necesita antes actualizacion-celular.sql (correo_actual).
--
-- Cada persona que está en el en vivo de la web con su cuenta manda un «latido» cada 30 segundos.
-- Cuenta como conectada si su último latido tiene menos de 75 segundos.
--   - Todos ven solo el NÚMERO de conectados (conectados_en_vivo).
--   - Solo el administrador ve QUIÉNES son (tabla viendo_en_vivo, desde el Panel del creador).
-- =====================================================================

create table if not exists public.viendo_en_vivo (
  cuenta  text primary key,               -- correo o celular de la cuenta
  modo    text not null default '',       -- programa, mundo, ninos, biblia…
  visto   timestamptz not null default now()
);
create index if not exists viendo_en_vivo_visto on public.viendo_en_vivo (visto);
alter table public.viendo_en_vivo enable row level security;
revoke all on public.viendo_en_vivo from anon, authenticated;
grant select on public.viendo_en_vivo to authenticated;
drop policy if exists "admin ve conectados" on public.viendo_en_vivo;
create policy "admin ve conectados" on public.viendo_en_vivo for select to authenticated using (public.es_admin());

-- Latido: guarda que esta cuenta sigue viendo y devuelve cuántas personas ven ese modo (y el total).
create or replace function public.latido_en_vivo(p_modo text default 'programa')
returns json language plpgsql security definer set search_path = public, auth as $$
declare
  v_cuenta text := public.correo_actual();
  v_modo   text := left(regexp_replace(coalesce(p_modo, ''), '[^a-z0-9_-]', '', 'g'), 20);
begin
  if v_cuenta is not null then
    insert into public.viendo_en_vivo (cuenta, modo, visto) values (v_cuenta, v_modo, now())
    on conflict (cuenta) do update set modo = excluded.modo, visto = now();
  end if;
  if random() < 0.02 then
    delete from public.viendo_en_vivo where visto < now() - interval '1 day';
  end if;
  return public.conectados_en_vivo();
end $$;

-- Salir: al cerrar el en vivo deja de contar al instante.
create or replace function public.salir_en_vivo()
returns void language sql security definer set search_path = public, auth as $$
  delete from public.viendo_en_vivo where cuenta = public.correo_actual();
$$;

-- Número de conectados (sin datos personales): {"programa": 12, "total": 15}
create or replace function public.conectados_en_vivo()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'programa', (select count(*) from public.viendo_en_vivo where visto > now() - interval '75 seconds' and modo = 'programa'),
    'total',    (select count(*) from public.viendo_en_vivo where visto > now() - interval '75 seconds'));
$$;

revoke all on function public.latido_en_vivo(text) from public;
revoke all on function public.salir_en_vivo() from public;
revoke all on function public.conectados_en_vivo() from public;
grant execute on function public.latido_en_vivo(text) to authenticated;
grant execute on function public.salir_en_vivo() to authenticated;
grant execute on function public.conectados_en_vivo() to anon, authenticated;

-- Comprobación: debe mostrar conectados_ok = true.
select to_regprocedure('public.latido_en_vivo(text)') is not null
   and to_regclass('public.viendo_en_vivo') is not null as conectados_ok;
