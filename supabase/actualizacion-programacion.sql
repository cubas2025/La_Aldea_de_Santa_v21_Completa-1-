-- =====================================================================
-- Actualización: «📺 Programación del canal» (el en vivo como un canal de TV con horarios).
-- Supabase → SQL Editor → New query → pega este archivo → Run.
-- Se puede ejecutar más de una vez. Necesita antes actualizacion-transmision.sql.
--
-- Agrega a la tabla transmision:
--   programa        la parrilla de horarios (se edita en /admin → «📺 Programación del canal»)
--   forzado_*       «Transmitir ahora»: el programa que elegiste en el panel y hasta qué hora
-- y activa los avisos al instante (Realtime), para que las pantallas de OBS cambien en segundos.
-- =====================================================================

alter table public.transmision add column if not exists programa        jsonb;
alter table public.transmision add column if not exists forzado_modo    text not null default '';
alter table public.transmision add column if not exists forzado_arg     text not null default '';
alter table public.transmision add column if not exists forzado_titulo  text not null default '';
alter table public.transmision add column if not exists forzado_hasta   timestamptz;

insert into public.transmision (id) values (1) on conflict do nothing;

-- Avisos al instante cuando cambias la programación desde el panel
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'transmision') then
    alter publication supabase_realtime add table public.transmision;
  end if;
end $$;

-- (Los permisos ya existen: todos pueden ver la transmisión y solo el administrador puede cambiarla.)
