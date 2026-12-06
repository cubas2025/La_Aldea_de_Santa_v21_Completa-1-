-- =====================================================================
-- «🌍 Cuentos del mundo»: la fila de cuentos de los niños, igual en TODOS los dispositivos.
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- Necesita actualizacion-cuentos-en-vivo.sql (tabla cuentos_aire).
--
-- Cada cuento que un niño transmite recibe un TURNO del servidor (hora de inicio y de fin, 3 min 15 s).
-- Todas las pantallas leen la misma fila y la hora del servidor, así que todas ven el mismo cuento
-- en el mismo segundo. Entre turno y turno se cuentan los cuentos clásicos (El gigante egoísta, etc.).
-- Al final debe salir mundo_ok = true.
-- =====================================================================

alter table public.cuentos_aire add column if not exists inicio timestamptz;
alter table public.cuentos_aire add column if not exists fin    timestamptz;
create index if not exists cuentos_aire_fin on public.cuentos_aire (fin);

-- Igual que antes (mismos filtros), pero además reserva el turno en la fila.
create or replace function public.enviar_cuento_aire(
  p_nombre text, p_lugar text, p_edad integer, p_genero text, p_cuento integer, p_eleccion integer)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_nombre text := left(btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g')), 30);
  v_lugar  text := left(btrim(regexp_replace(coalesce(p_lugar, ''), '\s+', ' ', 'g')), 40);
  v_todo   text;
  v_id     bigint;
  v_ini    timestamptz;
  v_dur    interval := interval '195 seconds';   -- portal 22 s + 6 páginas de 26 s + final 17 s
begin
  if v_nombre !~ '^[A-Za-zÁÉÍÓÚÜÑáéíóúüñÀ-ÿ'' .-]{2,30}$' then
    raise exception 'Escribe solo el nombre (letras), sin números ni símbolos.';
  end if;
  if v_lugar <> '' and v_lugar !~ '^[A-Za-zÁÉÍÓÚÜÑáéíóúüñÀ-ÿ'' .,-]{2,40}$' then
    raise exception 'Escribe la ciudad solo con letras.';
  end if;
  v_todo := lower(translate(v_nombre || ' ' || v_lugar, 'ÁÉÍÓÚÜáéíóúü', 'AEIOUUaeiouu'));
  if v_todo ~ '\m(puta|puto|putas|mierda|verga|pene|culo|caca|sexo|porno|nazi|joder|idiota|marica|maricon|fuck|shit|dick|bitch|pussy)\M' or v_todo ~ '(cojud|huevon|pendej|cabron|chingad|imbecil|estupid|hitler)' then
    raise exception 'Ese nombre no se puede transmitir. Escribe el nombre del niño o niña.';
  end if;
  if p_cuento is null or p_cuento < 0 or p_cuento > 99 then raise exception 'Cuento no válido.'; end if;

  perform pg_advisory_xact_lock(424242);   -- de uno en uno: dos cuentos nunca reciben el mismo turno
  if exists (select 1 from public.cuentos_aire where lower(nombre) = lower(v_nombre) and creado > now() - interval '1 hour') then
    raise exception 'El cuento de % ya está en Cuentos del mundo. ¡Míralo en el en vivo!', v_nombre;
  end if;
  if (select count(*) from public.cuentos_aire where fin > now()) >= 30 then
    raise exception 'La fila de Cuentos del mundo está llena. Inténtalo en unos minutos.';
  end if;

  select greatest(now() + interval '15 seconds', coalesce(max(fin), now())) into v_ini
    from public.cuentos_aire where fin > now();
  insert into public.cuentos_aire (nombre, lugar, edad, genero, cuento, eleccion, inicio, fin)
  values (v_nombre, v_lugar,
          case when p_edad between 1 and 17 then p_edad end,
          case when p_genero in ('girl','boy') then p_genero else 'neutral' end,
          p_cuento, case when p_eleccion = 1 then 1 else 0 end, v_ini, v_ini + v_dur)
  returning id into v_id;
  return json_build_object('id', v_id, 'inicio', v_ini, 'fin', v_ini + v_dur, 'ahora', now(),
    'puesto', (select count(*) from public.cuentos_aire where fin > now() and inicio <= v_ini),
    'en_fila', (select count(*) from public.cuentos_aire where fin > now()));
end $$;

-- Lo que leen las pantallas: la hora del servidor y la fila (lo que sigue y lo de la última hora, para la cinta).
create or replace function public.cuentos_mundo()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('ahora', now(), 'filas', coalesce((
    select json_agg(x order by x.inicio) from (
      select id, nombre, lugar, edad, genero, cuento, eleccion, inicio, fin
        from public.cuentos_aire
       where inicio is not null and fin > now() - interval '1 hour'
       order by inicio limit 80) x), '[]'::json));
$$;

revoke all on function public.enviar_cuento_aire(text, text, integer, text, integer, integer) from public;
grant execute on function public.enviar_cuento_aire(text, text, integer, text, integer, integer) to anon, authenticated;
revoke all on function public.cuentos_mundo() from public;
grant execute on function public.cuentos_mundo() to anon, authenticated;

do $$ begin
  alter publication supabase_realtime add table public.cuentos_aire;
exception when duplicate_object then null; end $$;

-- Comprobación: debe salir mundo_ok = true.
select exists (select 1 from pg_proc where proname = 'cuentos_mundo')
   and exists (select 1 from information_schema.columns where table_name = 'cuentos_aire' and column_name = 'inicio') as mundo_ok;
