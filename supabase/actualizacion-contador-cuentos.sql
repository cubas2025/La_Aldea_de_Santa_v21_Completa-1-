-- =====================================================================
-- Contador «¿Cuántos niños y niñas crearon su cuento de Navidad?» (sale en la cinta de los en vivos).
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- Necesita esquema.sql (tabla contadores) y actualizacion-cuentos-del-mundo.sql.
--
-- Cuenta niños DISTINTOS (nombre + ciudad): si el mismo niño crea su cuento otra vez, no suma.
-- No se guarda el nombre: solo una huella (md5) para saber si ya se contó.
-- Al final debe salir contador_ok = true y el total actual.
-- =====================================================================

create table if not exists public.cuentos_creados (
  clave  text primary key,              -- md5(nombre|ciudad), sin datos legibles
  creado timestamptz not null default now()
);
alter table public.cuentos_creados enable row level security;   -- sin políticas: nadie la lee desde la web

insert into public.contadores (clave, total) values ('cuentos', 0) on conflict (clave) do nothing;

create or replace function public.contar_cuento(p_nombre text, p_lugar text)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_n text := lower(btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g')));
  v_l text := lower(btrim(regexp_replace(coalesce(p_lugar, ''), '\s+', ' ', 'g')));
  v_rows integer := 0;
begin
  if v_n ~ '^[a-záéíóúüñà-ÿ'' .-]{2,30}$' and char_length(v_l) <= 40 then
    insert into public.cuentos_creados (clave) values (md5(v_n || '|' || v_l)) on conflict (clave) do nothing;
    get diagnostics v_rows = row_count;
    if v_rows > 0 then update public.contadores set total = total + 1 where clave = 'cuentos'; end if;
  end if;
  return (select total from public.contadores where clave = 'cuentos');
end $$;

-- Los cuentos ya transmitidos también cuentan.
insert into public.cuentos_creados (clave)
  select distinct md5(lower(btrim(nombre)) || '|' || lower(btrim(lugar))) from public.cuentos_aire
  on conflict (clave) do nothing;
update public.contadores set total = (select count(*) from public.cuentos_creados) where clave = 'cuentos';

-- La fila de Cuentos del mundo ahora también trae el total.
create or replace function public.cuentos_mundo()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('ahora', now(),
    'cuentos', (select total from public.contadores where clave = 'cuentos'),
    'filas', coalesce((
    select json_agg(x order by x.inicio) from (
      select id, nombre, lugar, edad, genero, cuento, eleccion, inicio, fin
        from public.cuentos_aire
       where inicio is not null and fin > now() - interval '1 hour'
       order by inicio limit 80) x), '[]'::json));
$$;

revoke all on function public.contar_cuento(text, text) from public;
grant execute on function public.contar_cuento(text, text) to anon, authenticated;
revoke all on function public.cuentos_mundo() from public;
grant execute on function public.cuentos_mundo() to anon, authenticated;

-- Comprobación: debe salir contador_ok = true.
select exists (select 1 from pg_proc where proname = 'contar_cuento') as contador_ok,
       (select total from public.contadores where clave = 'cuentos') as cuentos_creados;
