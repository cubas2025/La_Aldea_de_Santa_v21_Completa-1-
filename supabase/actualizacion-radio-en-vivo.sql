-- 📻 Radio en vivo dentro de la web: mientras transmites desde la Consola del presentador («📻 Radio en la app»),
-- quienes iniciaron sesión en la web te escuchan en vivo (tu música + tu voz). El audio NO se guarda en ningún lado:
-- Cloudflare Realtime solo lo reenvía en el momento. Aquí se guarda únicamente qué transmisión está al aire.
-- Supabase → SQL Editor → New query → pega este archivo → Run. Al final debe salir radio_ok = true.
-- Requiere actualizacion-transmision.sql (tabla transmision). Se puede ejecutar más de una vez.
alter table public.transmision add column if not exists radio_sesion text not null default '';
alter table public.transmision add column if not exists radio_titulo text not null default '';
alter table public.transmision add column if not exists radio_hasta timestamptz;
alter table public.transmision add column if not exists radio_video boolean not null default false;   -- true = en vivo con video (cámara/transmisión)
select exists (select 1 from information_schema.columns
               where table_schema = 'public' and table_name = 'transmision' and column_name = 'radio_video') as radio_ok;
