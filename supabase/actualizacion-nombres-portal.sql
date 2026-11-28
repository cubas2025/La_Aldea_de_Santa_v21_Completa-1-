-- =====================================================================
-- Actualización: «Nombres en vivo» independiente con portal mágico.
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- Necesita que antes se hayan ejecutado actualizacion-duende.sql y actualizacion-nombres-guardados.sql
-- (este último crea el espacio de fotos «fotos-en-vivo», que también usa el portal).
--
-- Desde /admin → Transmisión → «Nombres en vivo · portal mágico» envías:
--   nombre  → nombre + lugar: sale en el portal con la bandera del país y Estelvia lo lee.
--   foto    → foto + nombre: el portal se abre con la foto y el nombre debajo.
--   frase   → una frase completa para el cuadro verde (el narrador la lee).
--   gracias → un agradecimiento a un donador (cuadro verde y portal con corazón).
-- =====================================================================

alter table public.nombres_duende add column if not exists tipo  text not null default 'nombre';
alter table public.nombres_duende add column if not exists texto text not null default '';
alter table public.nombres_duende add column if not exists foto  text not null default '';
alter table public.nombres_duende add column if not exists pais  text not null default '';

-- El nombre ya no es obligatorio (las frases no lo llevan), pero sigue con un máximo de 80 letras.
alter table public.nombres_duende drop constraint if exists nombres_duende_nombre_check;
alter table public.nombres_duende add constraint nombres_duende_nombre_check check (char_length(nombre) <= 80);

alter table public.nombres_duende drop constraint if exists nombres_duende_tipo_check;
alter table public.nombres_duende add constraint nombres_duende_tipo_check check (tipo in ('nombre','foto','frase','gracias'));
alter table public.nombres_duende drop constraint if exists nombres_duende_texto_check;
alter table public.nombres_duende add constraint nombres_duende_texto_check check (char_length(texto) <= 300);
alter table public.nombres_duende drop constraint if exists nombres_duende_foto_check;
alter table public.nombres_duende add constraint nombres_duende_foto_check check (char_length(foto) <= 500);
alter table public.nombres_duende drop constraint if exists nombres_duende_pais_check;
alter table public.nombres_duende add constraint nombres_duende_pais_check check (pais ~ '^([a-z]{2})?$');
-- Cada fila trae algo que mostrar: un nombre o un texto.
alter table public.nombres_duende drop constraint if exists nombres_duende_algo_check;
alter table public.nombres_duende add constraint nombres_duende_algo_check check (char_length(nombre) > 0 or char_length(texto) > 0);
