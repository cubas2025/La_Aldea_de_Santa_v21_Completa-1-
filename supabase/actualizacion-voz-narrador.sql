-- 🎙 Estudio de voz: las grabaciones de tu voz para el narrador del en vivo.
-- Ejecútalo una vez en Supabase → SQL Editor → New query → Run. Al final debe salir voz_ok = true.
-- Requiere esquema.sql (función es_admin y tabla admins).
--  · Carpeta pública «voz-narrador»: cualquiera puede escuchar; solo el administrador sube o borra.
--  · Tabla voz_narrador: qué texto ya tiene tu voz grabada (la clave sale del texto que dice el narrador).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voz-narrador', 'voz-narrador', true, 15728640,
        array['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/aac','audio/wav'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
                               allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin sube voz" on storage.objects;
create policy "admin sube voz" on storage.objects for insert to authenticated
  with check (bucket_id = 'voz-narrador' and public.es_admin());
drop policy if exists "admin cambia voz" on storage.objects;
create policy "admin cambia voz" on storage.objects for update to authenticated
  using (bucket_id = 'voz-narrador' and public.es_admin());
drop policy if exists "admin borra voz" on storage.objects;
create policy "admin borra voz" on storage.objects for delete to authenticated
  using (bucket_id = 'voz-narrador' and public.es_admin());
drop policy if exists "admin ve voz" on storage.objects;
create policy "admin ve voz" on storage.objects for select to authenticated
  using (bucket_id = 'voz-narrador' and public.es_admin());

create table if not exists public.voz_narrador (
  clave       text primary key,
  ruta        text not null,
  dur_ms      integer not null default 0,
  titulo      text,
  texto       text,
  actualizado timestamptz not null default now()
);
alter table public.voz_narrador enable row level security;

drop policy if exists "todos escuchan la voz" on public.voz_narrador;
create policy "todos escuchan la voz" on public.voz_narrador for select to anon, authenticated using (true);
drop policy if exists "admin graba la voz" on public.voz_narrador;
create policy "admin graba la voz" on public.voz_narrador for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

grant select on public.voz_narrador to anon, authenticated;
grant insert, update, delete on public.voz_narrador to authenticated;

select to_regclass('public.voz_narrador') is not null
   and exists (select 1 from storage.buckets where id = 'voz-narrador') as voz_ok;
