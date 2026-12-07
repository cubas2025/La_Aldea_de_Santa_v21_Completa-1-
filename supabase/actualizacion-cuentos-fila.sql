-- =====================================================================
-- «🌍 Cuentos del mundo» · fila en orden de llegada, sin cortar el cuento que se está contando.
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- Necesita actualizacion-cuentos-del-mundo.sql.
--
-- Las pantallas del en vivo arman la programación con la hora en que se ENVIÓ cada cuento (creado):
-- el cuento nuevo espera a que termine el que se está narrando y sale después, en orden de llegada,
-- con todas sus páginas. Para eso esta función ahora devuelve «creado» y los cuentos del último día.
-- Al final debe salir fila_ok = true.
-- =====================================================================

create or replace function public.cuentos_mundo()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('ahora', now(), 'filas', coalesce((
    select json_agg(x order by x.creado, x.id) from (
      select id, nombre, lugar, edad, genero, cuento, eleccion, inicio, fin, creado
        from public.cuentos_aire
       where inicio is not null and creado > now() - interval '26 hours'
       order by creado, id limit 3000) x), '[]'::json));
$$;
revoke all on function public.cuentos_mundo() from public;
grant execute on function public.cuentos_mundo() to anon, authenticated;

create index if not exists cuentos_aire_creado on public.cuentos_aire (creado);

-- Comprobación: debe salir fila_ok = true.
select (public.cuentos_mundo() -> 'filas') is not null as fila_ok;
