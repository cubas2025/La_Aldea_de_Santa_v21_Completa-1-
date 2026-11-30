-- =====================================================================
-- Actualización: frases para la animación entre partidas del quiz y promoción de libros (en vivo «Colores»).
-- Amplía los tipos de public.mensajes_aire: 'frase', 'pregunta', 'animacion', 'promo'.
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- (Antes debe estar ejecutado supabase/actualizacion-mensajes.sql)
-- =====================================================================

alter table public.mensajes_aire drop constraint if exists mensajes_aire_tipo_check;
alter table public.mensajes_aire add constraint mensajes_aire_tipo_check
  check (tipo in ('frase','pregunta','animacion','promo'));
