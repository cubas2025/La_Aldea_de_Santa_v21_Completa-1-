-- =====================================================================
-- Actualización: envíos desde /admin al en vivo «✨ Portal mágico» (nombres, lugar y fotos).
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- Necesita esquema.sql (función es_admin) y el espacio de fotos «fotos-en-vivo»
-- (lo crean actualizacion-nombres-guardados.sql o actualizacion-fotos-en-vivo.sql, ya ejecutados).
-- =====================================================================

create table if not exists public.portal_aire (
  id      bigserial primary key,
  nombre  text not null check (char_length(nombre) between 1 and 80),
  lugar   text not null default '' check (char_length(lugar) <= 80),
  pais    text not null default '' check (pais ~ '^([a-z]{2})?$'),
  genero  text not null default '' check (genero in ('','boy','girl')),
  foto    text not null default '' check (char_length(foto) <= 500),
  creado  timestamptz not null default now()
);
create index if not exists portal_aire_creado on public.portal_aire (creado);
alter table public.portal_aire enable row level security;

drop policy if exists "ver portal aire" on public.portal_aire;
create policy "ver portal aire" on public.portal_aire for select to anon, authenticated using (true);
drop policy if exists "admin envia portal aire" on public.portal_aire;
create policy "admin envia portal aire" on public.portal_aire for insert to authenticated with check (public.es_admin());
drop policy if exists "admin borra portal aire" on public.portal_aire;
create policy "admin borra portal aire" on public.portal_aire for delete to authenticated using (public.es_admin());

grant select on public.portal_aire to anon, authenticated;
grant insert, delete on public.portal_aire to authenticated;
grant usage, select on sequence public.portal_aire_id_seq to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.portal_aire;
exception when duplicate_object then null; end $$;
