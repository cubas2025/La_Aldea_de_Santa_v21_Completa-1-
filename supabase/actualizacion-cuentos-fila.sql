-- =====================================================================
-- «🌍 Cuentos del mundo» · fila en orden de llegada y consultas LIGERAS (para cientos de pantallas a la vez).
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez
-- (si ya ejecutaste una versión anterior de este archivo, ejecútalo otra vez).
-- Necesita actualizacion-cuentos-del-mundo.sql y actualizacion-contador-cuentos.sql.
--
-- - Las pantallas arman la programación con la hora en que se ENVIÓ cada cuento (creado): el cuento nuevo
--   espera a que termine el que se está narrando y sale después, en orden de llegada, con todas sus páginas.
-- - cuentos_mundo()          → la fila del día completa (al abrir la pantalla y cada 3 horas).
--   cuentos_mundo(p_desde)   → solo los cuentos con id mayor a p_desde (normalmente ninguno): casi no gasta datos.
-- - Incluye el total de «cuentos creados por niños» para la cinta.
-- Al final debe salir fila_ok = true.
-- =====================================================================

drop function if exists public.cuentos_mundo();

create or replace function public.cuentos_mundo(p_desde bigint default 0)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'ahora', now(),
    'incremental', coalesce(p_desde, 0) > 0,
    'cuentos', (select total from public.contadores where clave = 'cuentos'),
    'filas', coalesce((
      select json_agg(x order by x.creado, x.id) from (
        select id, nombre, lugar, edad, genero, cuento, eleccion, creado
          from public.cuentos_aire
         where inicio is not null
           and creado > now() - interval '26 hours'
           and id > coalesce(p_desde, 0)
         order by creado, id limit 3000) x), '[]'::json));
$$;
revoke all on function public.cuentos_mundo(bigint) from public;
grant execute on function public.cuentos_mundo(bigint) to anon, authenticated;

create index if not exists cuentos_aire_creado on public.cuentos_aire (creado);

-- Comprobación: debe salir fila_ok = true.
select (public.cuentos_mundo() -> 'filas') is not null
   and (public.cuentos_mundo(999999999) ->> 'incremental')::boolean as fila_ok;
