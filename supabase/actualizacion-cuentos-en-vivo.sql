-- =====================================================================
-- Cuentos creados por los niños → transmitidos en el en vivo de cuentos.
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- Necesita esquema.sql (función es_admin).
--
-- Solo se guardan nombre, lugar, edad, el número del cuento y la elección del niño. NUNCA fotos.
-- Cualquiera puede enviar (desde la web, botón «Transmitir en el en vivo»), pero con frenos:
--   · solo letras en nombre y lugar, sin palabras feas;
--   · el mismo nombre no se repite en 1 hora;
--   · como máximo 40 cuentos por hora en total.
-- El administrador puede borrar uno (desde la tabla cuentos_aire en Supabase) y deja de salir en la cinta.
-- Al final debe salir cuentos_ok = true.
-- =====================================================================

create table if not exists public.cuentos_aire (
  id        bigserial primary key,
  nombre    text not null check (char_length(nombre) between 2 and 30),
  lugar     text not null default '' check (char_length(lugar) <= 40),
  edad      smallint check (edad between 1 and 17),
  genero    text not null default 'neutral' check (genero in ('neutral','girl','boy')),
  cuento    smallint not null check (cuento between 0 and 99),
  eleccion  smallint not null default 0 check (eleccion in (0, 1)),
  creado    timestamptz not null default now()
);
create index if not exists cuentos_aire_creado on public.cuentos_aire (creado);
alter table public.cuentos_aire enable row level security;

drop policy if exists "ver cuentos aire" on public.cuentos_aire;
create policy "ver cuentos aire" on public.cuentos_aire for select to anon, authenticated using (true);
drop policy if exists "admin borra cuentos aire" on public.cuentos_aire;
create policy "admin borra cuentos aire" on public.cuentos_aire for delete to authenticated using (public.es_admin());
grant select on public.cuentos_aire to anon, authenticated;
grant delete on public.cuentos_aire to authenticated;

create or replace function public.enviar_cuento_aire(
  p_nombre text, p_lugar text, p_edad integer, p_genero text, p_cuento integer, p_eleccion integer)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_nombre text := left(btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g')), 30);
  v_lugar  text := left(btrim(regexp_replace(coalesce(p_lugar, ''), '\s+', ' ', 'g')), 40);
  v_todo   text;
  v_id     bigint;
begin
  if v_nombre !~ '^[A-Za-zÁÉÍÓÚÜÑáéíóúüñÀ-ÿ'' .-]{2,30}$' then
    raise exception 'Escribe solo el nombre (letras), sin números ni símbolos.';
  end if;
  if v_lugar <> '' and v_lugar !~ '^[A-Za-zÁÉÍÓÚÜÑáéíóúüñÀ-ÿ'' .,-]{2,40}$' then
    raise exception 'Escribe la ciudad solo con letras.';
  end if;
  v_todo := lower(translate(v_nombre || ' ' || v_lugar, 'ÁÉÍÓÚÜáéíóúü', 'AEIOUUaeiouu'));
  -- palabras completas (\m \M) para no bloquear nombres como Penélope o Maricela
  if v_todo ~ '\m(puta|puto|putas|mierda|verga|pene|culo|caca|sexo|porno|nazi|joder|idiota|marica|maricon|fuck|shit|dick|bitch|pussy)\M' or v_todo ~ '(cojud|huevon|pendej|cabron|chingad|imbecil|estupid|hitler)' then
    raise exception 'Ese nombre no se puede transmitir. Escribe el nombre del niño o niña.';
  end if;
  if p_cuento is null or p_cuento < 0 or p_cuento > 99 then raise exception 'Cuento no válido.'; end if;
  if exists (select 1 from public.cuentos_aire where lower(nombre) = lower(v_nombre) and creado > now() - interval '1 hour') then
    raise exception 'El cuento de % ya se transmitió hace poco. ¡Míralo en el en vivo de cuentos!', v_nombre;
  end if;
  if (select count(*) from public.cuentos_aire where creado > now() - interval '1 hour') >= 40 then
    raise exception 'Hay muchos cuentos en la fila del en vivo. Inténtalo en unos minutos.';
  end if;
  insert into public.cuentos_aire (nombre, lugar, edad, genero, cuento, eleccion)
  values (v_nombre, v_lugar,
          case when p_edad between 1 and 17 then p_edad end,
          case when p_genero in ('girl','boy') then p_genero else 'neutral' end,
          p_cuento, case when p_eleccion = 1 then 1 else 0 end)
  returning id into v_id;
  return json_build_object('id', v_id,
    'en_fila', (select count(*) from public.cuentos_aire where creado > now() - interval '30 minutes'));
end $$;

revoke all on function public.enviar_cuento_aire(text, text, integer, text, integer, integer) from public;
grant execute on function public.enviar_cuento_aire(text, text, integer, text, integer, integer) to anon, authenticated;

do $$ begin
  alter publication supabase_realtime add table public.cuentos_aire;
exception when duplicate_object then null; end $$;

-- Comprobación: debe salir cuentos_ok = true.
select exists (select 1 from pg_proc where proname = 'enviar_cuento_aire')
   and exists (select 1 from pg_tables where tablename = 'cuentos_aire') as cuentos_ok;
