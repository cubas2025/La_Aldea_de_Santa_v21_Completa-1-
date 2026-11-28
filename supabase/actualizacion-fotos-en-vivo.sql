-- =====================================================================
-- Actualización: en vivo «📷 Fotos» (independiente de la Lista de los buenos y de «Nombres»).
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- Necesita esquema.sql (función es_admin). Crea su propia tabla y el espacio de fotos si aún no existe.
-- Desde /admin → Transmisión → «📷 Fotos en vivo» envías foto + nombre (+ lugar); la transmisión «Fotos»
-- la recibe al instante: Santa dice el nombre con su voz y la foto aparece en la pantalla verde.
-- =====================================================================

create table if not exists public.fotos_aire (
  id      bigserial primary key,
  nombre  text not null check (char_length(nombre) between 1 and 80),
  lugar   text not null default '' check (char_length(lugar) <= 80),
  pais    text not null default '' check (pais ~ '^([a-z]{2})?$'),
  genero  text not null default 'boy' check (genero in ('boy','girl')),
  foto    text not null check (char_length(foto) between 1 and 500),
  creado  timestamptz not null default now()
);
create index if not exists fotos_aire_creado on public.fotos_aire (creado);
alter table public.fotos_aire enable row level security;

drop policy if exists "ver fotos aire" on public.fotos_aire;
create policy "ver fotos aire" on public.fotos_aire for select to anon, authenticated using (true);
drop policy if exists "admin envia fotos aire" on public.fotos_aire;
create policy "admin envia fotos aire" on public.fotos_aire for insert to authenticated with check (public.es_admin());
drop policy if exists "admin borra fotos aire" on public.fotos_aire;
create policy "admin borra fotos aire" on public.fotos_aire for delete to authenticated using (public.es_admin());

grant select on public.fotos_aire to anon, authenticated;
grant insert, delete on public.fotos_aire to authenticated;
grant usage, select on sequence public.fotos_aire_id_seq to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.fotos_aire;
exception when duplicate_object then null; end $$;

-- Espacio de fotos (el mismo de «Nombres guardados en vivo»; si ya existe, no cambia nada importante).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-en-vivo', 'fotos-en-vivo', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg','image/png','image/webp'];
drop policy if exists "admin sube fotos en vivo" on storage.objects;
create policy "admin sube fotos en vivo" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos-en-vivo' and public.es_admin());
drop policy if exists "admin borra fotos en vivo" on storage.objects;
create policy "admin borra fotos en vivo" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos-en-vivo' and public.es_admin());
drop policy if exists "admin ve fotos en vivo" on storage.objects;
create policy "admin ve fotos en vivo" on storage.objects for select to authenticated
  using (bucket_id = 'fotos-en-vivo' and public.es_admin());
