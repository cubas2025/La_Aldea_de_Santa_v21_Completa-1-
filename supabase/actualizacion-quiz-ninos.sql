-- =====================================================================
-- Quiz Niños: ranking propio (gratis, sin pago).
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- Necesita actualizacion-ranking-quiz.sql (tablas jugadores_quiz y partidas_quiz).
--
-- Las partidas del Quiz Niños se guardan con origen 'ninos'. El ranking del Quiz Niños solo suma esas partidas;
-- el ranking general del gran reto sigue igual. Al final debe salir una fila con ninos_ok = true.
-- =====================================================================

alter table public.partidas_quiz drop constraint if exists partidas_quiz_origen_check;
alter table public.partidas_quiz add constraint partidas_quiz_origen_check check (origen in ('quiz', 'descarga', 'ninos'));
create index if not exists partidas_quiz_origen on public.partidas_quiz (origen, creado);

-- Igual que antes, pero acepta origen 'ninos'. Freno contra trampas: una partida cada 40 segundos y hasta 80 por día.
create or replace function public.sumar_partida_quiz(
  p_jugador uuid, p_apodo text, p_pais text, p_aciertos integer, p_origen text default 'quiz')
returns json language plpgsql security definer set search_path = public as $$
declare
  v_apodo text := left(btrim(regexp_replace(coalesce(p_apodo, ''), '\s+', ' ', 'g')), 20);
  v_pais  text := lower(coalesce(p_pais, ''));
  v_aciertos integer := greatest(0, least(coalesce(p_aciertos, 0), 10));
  v_origen text := case when p_origen in ('descarga', 'ninos') then p_origen else 'quiz' end;
  v_guardada boolean := false;
  r public.jugadores_quiz;
begin
  if p_jugador is null or char_length(v_apodo) < 2 or v_pais !~ '^[a-z]{2}$' then
    raise exception 'Escribe tu apodo y elige tu país.';
  end if;
  insert into public.jugadores_quiz (id, apodo, pais) values (p_jugador, v_apodo, v_pais)
  on conflict (id) do update set apodo = excluded.apodo, pais = excluded.pais;

  if not exists (select 1 from public.partidas_quiz where jugador = p_jugador and creado > now() - interval '40 seconds')
     and (select count(*) from public.partidas_quiz where jugador = p_jugador and creado > now() - interval '1 day') < 80 then
    insert into public.partidas_quiz (jugador, aciertos, origen) values (p_jugador, v_aciertos, v_origen);
    update public.jugadores_quiz set puntos = puntos + v_aciertos, partidas = partidas + 1, actualizado = now()
     where id = p_jugador;
    v_guardada := true;
  end if;

  select * into r from public.jugadores_quiz where id = p_jugador;
  if v_origen = 'ninos' then
    return json_build_object(
      'guardada', v_guardada,
      'puntos', (select coalesce(sum(aciertos), 0) from public.partidas_quiz where jugador = p_jugador and origen = 'ninos'),
      'partidas', (select count(*) from public.partidas_quiz where jugador = p_jugador and origen = 'ninos'),
      'puesto', (select puesto from public.ranking_quiz_ninos('total', 100000, p_jugador) x where x.yo limit 1),
      'semana', (select coalesce(sum(aciertos), 0) from public.partidas_quiz
                  where jugador = p_jugador and origen = 'ninos' and creado >= public.inicio_semana_quiz())
    );
  end if;
  return json_build_object(
    'guardada', v_guardada,
    'puntos', r.puntos,
    'partidas', r.partidas,
    'puesto', (select count(*) + 1 from public.jugadores_quiz j
                where j.puntos > r.puntos
                   or (j.puntos = r.puntos and (j.partidas < r.partidas
                       or (j.partidas = r.partidas and j.actualizado < r.actualizado)))),
    'semana', (select coalesce(sum(aciertos), 0) from public.partidas_quiz
                where jugador = p_jugador and creado >= public.inicio_semana_quiz())
  );
end $$;

-- Tabla de posiciones del Quiz Niños: p_periodo = 'semana' o 'total'. p_jugador (opcional) marca tu fila como «yo».
create or replace function public.ranking_quiz_ninos(p_periodo text default 'semana', p_limite integer default 50, p_jugador uuid default null)
returns table (puesto bigint, apodo text, pais text, puntos bigint, partidas bigint, yo boolean)
language sql stable security definer set search_path = public as $$
  with suma as (
    select p.jugador, sum(p.aciertos)::bigint as puntos, count(*)::bigint as partidas, max(p.creado) as ultima
      from public.partidas_quiz p
     where p.origen = 'ninos'
       and (p_periodo = 'total' or p.creado >= public.inicio_semana_quiz())
     group by p.jugador
  ), orden as (
    select j.id, j.apodo, j.pais, s.puntos, s.partidas,
           row_number() over (order by s.puntos desc, s.partidas asc, s.ultima asc) as puesto
      from suma s join public.jugadores_quiz j on j.id = s.jugador
     where s.puntos > 0
  )
  select puesto, apodo, pais, puntos, partidas, (id = p_jugador) as yo
    from orden
   where puesto <= greatest(1, least(coalesce(p_limite, 50), 100000)) or id = p_jugador
   order by puesto;
$$;

revoke all on function public.sumar_partida_quiz(uuid, text, text, integer, text) from public;
revoke all on function public.ranking_quiz_ninos(text, integer, uuid) from public;
grant execute on function public.sumar_partida_quiz(uuid, text, text, integer, text) to anon, authenticated;
grant execute on function public.ranking_quiz_ninos(text, integer, uuid) to anon, authenticated;

-- Comprobación: debe salir ninos_ok = true.
select exists (select 1 from pg_proc where proname = 'ranking_quiz_ninos')
   and exists (select 1 from pg_constraint where conname = 'partidas_quiz_origen_check'
               and pg_get_constraintdef(oid) like '%ninos%') as ninos_ok;
