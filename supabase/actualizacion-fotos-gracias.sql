-- =====================================================================
-- Actualización: agradecimientos a donadores en el en vivo «📷 Fotos».
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- Necesita que antes se haya ejecutado actualizacion-fotos-en-vivo.sql.
-- Desde /admin → «📷 Fotos en vivo» → «Agradecer a un donador» escribes el nombre (y si quieres, el mensaje):
-- sale en la transmisión «Fotos» y lo lee Estelvia, la guardiana que narra.
-- =====================================================================

alter table public.fotos_aire add column if not exists tipo  text not null default 'foto';
alter table public.fotos_aire add column if not exists texto text not null default '';

alter table public.fotos_aire drop constraint if exists fotos_aire_tipo_check;
alter table public.fotos_aire add constraint fotos_aire_tipo_check check (tipo in ('foto','gracias'));
alter table public.fotos_aire drop constraint if exists fotos_aire_texto_check;
alter table public.fotos_aire add constraint fotos_aire_texto_check check (char_length(texto) <= 300);
-- La foto solo es obligatoria para las fotos (los agradecimientos no la llevan).
alter table public.fotos_aire drop constraint if exists fotos_aire_foto_check;
alter table public.fotos_aire add constraint fotos_aire_foto_check check (char_length(foto) <= 500 and (tipo = 'gracias' or char_length(foto) >= 1));
alter table public.fotos_aire alter column foto set default '';
