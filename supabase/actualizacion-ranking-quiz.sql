-- =====================================================================
-- Ranking del quiz: puntos acumulados por partida (10 preguntas = hasta 10 puntos).
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- Necesita esquema.sql (usa public.es_admin()).
--
-- Cada jugador tiene un identificador secreto guardado en su navegador, un apodo y su país.
-- La web nunca muestra correos ni identificadores: solo apodo, bandera y puntos.
-- =====================================================================

create table if not exists public.jugadores_quiz (
  id          uuid primary key,
  apodo       text not null check (char_length(apodo) between 2 and 20),
  pais        text not null check (pais ~ '^[a-z]{2}$'),
  puntos      integer not null default 0,
  partidas    integer not null default 0,
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create table if not exists public.partidas_quiz (
  id        bigserial primary key,
  jugador   uuid not null references public.jugadores_quiz (id) on delete cascade,
  aciertos  smallint not null check (aciertos between 0 and 10),
  origen    text not null default 'quiz' check (origen in ('quiz', 'descarga')),
  creado    timestamptz not null default now()
);
create index if not exists partidas_quiz_creado on public.partidas_quiz (creado);
create index if not exists partidas_quiz_jugador on public.partidas_quiz (jugador, creado);
create index if not exists jugadores_quiz_puntos on public.jugadores_quiz (puntos desc);

alter table public.jugadores_quiz enable row level security;
alter table public.partidas_quiz  enable row level security;

-- Nadie lee las tablas directamente (los identificadores son secretos); solo el administrador.
drop policy if exists "admin jugadores" on public.jugadores_quiz;
create policy "admin jugadores" on public.jugadores_quiz for all to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists "admin partidas" on public.partidas_quiz;
create policy "admin partidas" on public.partidas_quiz for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Inicio de la semana del ranking: lunes 00:00, hora de Lima.
create or replace function public.inicio_semana_quiz() returns timestamptz
language sql stable as $$
  select (date_trunc('week', now() at time zone 'America/Lima')) at time zone 'America/Lima';
$$;

-- Guarda una partida y devuelve los puntos y el puesto del jugador.
-- Freno contra trampas: una partida cada 40 segundos y hasta 80 por día por jugador.
create or replace function public.sumar_partida_quiz(
  p_jugador uuid, p_apodo text, p_pais text, p_aciertos integer, p_origen text default 'quiz')
returns json language plpgsql security definer set search_path = public as $$
declare
  v_apodo text := left(btrim(regexp_replace(coalesce(p_apodo, ''), '\s+', ' ', 'g')), 20);
  v_pais  text := lower(coalesce(p_pais, ''));
  v_aciertos integer := greatest(0, least(coalesce(p_aciertos, 0), 10));
  v_origen text := case when p_origen = 'descarga' then 'descarga' else 'quiz' end;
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

-- Tabla de posiciones: p_periodo = 'semana' o 'total'. p_jugador (opcional) marca tu fila como «yo».
create or replace function public.ranking_quiz(p_periodo text default 'semana', p_limite integer default 50, p_jugador uuid default null)
returns table (puesto bigint, apodo text, pais text, puntos bigint, partidas bigint, yo boolean)
language sql stable security definer set search_path = public as $$
  with base as (
    select j.id, j.apodo, j.pais,
           case when p_periodo = 'total' then j.puntos::bigint
                else (select coalesce(sum(p.aciertos), 0) from public.partidas_quiz p
                       where p.jugador = j.id and p.creado >= public.inicio_semana_quiz()) end as puntos,
           case when p_periodo = 'total' then j.partidas::bigint
                else (select count(*) from public.partidas_quiz p
                       where p.jugador = j.id and p.creado >= public.inicio_semana_quiz()) end as partidas,
           j.actualizado
      from public.jugadores_quiz j
  ), orden as (
    select *, row_number() over (order by puntos desc, partidas asc, actualizado asc) as puesto
      from base where puntos > 0
  )
  select puesto, apodo, pais, puntos, partidas, (id = p_jugador) as yo
    from orden
   where puesto <= greatest(1, least(coalesce(p_limite, 50), 100)) or id = p_jugador
   order by puesto;
$$;

revoke all on function public.sumar_partida_quiz(uuid, text, text, integer, text) from public;
revoke all on function public.ranking_quiz(text, integer, uuid) from public;
grant execute on function public.sumar_partida_quiz(uuid, text, text, integer, text) to anon, authenticated;
grant execute on function public.ranking_quiz(text, integer, uuid) to anon, authenticated;
grant execute on function public.inicio_semana_quiz() to anon, authenticated;
