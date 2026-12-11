-- 🔴 Tu en vivo dentro de la web: mientras conduces desde la Consola del presentador, todos los que ven el en vivo en la
-- web ven tu transmisión de YouTube; al soltar el control (o 2 minutos después de cerrar la consola) vuelve la programación.
-- Supabase → SQL Editor → New query → pega este archivo → Run. Al final debe salir envivo_web_ok = true.
-- Requiere actualizacion-transmision.sql (tabla transmision).
alter table public.transmision add column if not exists conduce_hasta timestamptz;
alter table public.transmision add column if not exists conduce_video text not null default '';
select exists (select 1 from information_schema.columns
               where table_schema = 'public' and table_name = 'transmision' and column_name = 'conduce_hasta') as envivo_web_ok;
