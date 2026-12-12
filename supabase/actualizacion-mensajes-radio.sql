-- =====================================================================
-- Actualización: «💬 Mensajes a la radio»
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- Necesita que antes se haya ejecutado actualizacion-radio-en-vivo.sql (radio en vivo)
-- y actualizacion-nombres-guardados.sql (cinta «📜 EN VIVO»).
--
-- Mientras la radio está al aire, el público (web y CUBASTV Music) envía saludos, dedicatorias
-- y pedidos. Solo tú (o quien entra por /admin) los lee en la consola, y nada sale en pantalla
-- sin que toques «📺 Mostrar».
-- Protección: 1 mensaje cada 30 s por persona, máximo 40 por minuto en total, lista de bloqueados.
-- =====================================================================

create table if not exists public.radio_mensajes (
  id      bigserial primary key,
  creado  timestamptz not null default now(),
  nombre  text not null check (char_length(nombre) between 1 and 30),
  texto   text not null check (char_length(texto) between 1 and 150),
  origen  text not null default 'web' check (origen in ('web','music')),
  cuenta  text not null default '',
  clave   text not null default '',
  estado  text not null default 'nuevo' check (estado in ('nuevo','pantalla','leido','borrado'))
);
create index if not exists radio_mensajes_creado on public.radio_mensajes (creado desc);
create index if not exists radio_mensajes_clave on public.radio_mensajes (clave, creado desc);

create table if not exists public.radio_bloqueados (
  clave   text primary key,
  creado  timestamptz not null default now()
);

alter table public.radio_mensajes enable row level security;
alter table public.radio_bloqueados enable row level security;

-- Solo el administrador lee, marca y borra mensajes (el público no ve los mensajes de otros).
drop policy if exists "admin lee mensajes radio" on public.radio_mensajes;
create policy "admin lee mensajes radio" on public.radio_mensajes for select to authenticated using (public.es_admin());
drop policy if exists "admin marca mensajes radio" on public.radio_mensajes;
create policy "admin marca mensajes radio" on public.radio_mensajes for update to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists "admin bloqueados radio" on public.radio_bloqueados;
create policy "admin bloqueados radio" on public.radio_bloqueados for all to authenticated using (public.es_admin()) with check (public.es_admin());

revoke all on public.radio_mensajes from anon;
revoke all on public.radio_bloqueados from anon;
grant select, update on public.radio_mensajes to authenticated;
grant select, insert, delete on public.radio_bloqueados to authenticated;

-- Enviar un mensaje: solo con la radio al aire y respetando los límites.
-- Si la persona entró con su cuenta, se guarda su correo (lo ve solo el administrador).
create or replace function public.enviar_mensaje_radio(p_nombre text, p_texto text, p_origen text, p_clave text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_mail  text := coalesce(nullif(auth.jwt() ->> 'email', ''), '');
  v_clave text;
  v_nom   text := left(btrim(coalesce(p_nombre, '')), 30);
  v_txt   text := left(btrim(coalesce(p_texto, '')), 150);
begin
  if v_nom = '' or v_txt = '' then return 'vacio'; end if;
  if not exists (select 1 from public.transmision t where t.id = 1 and t.radio_sesion is not null and t.radio_hasta > now()) then
    return 'off';
  end if;
  v_clave := case when v_mail <> '' then 'c:' || lower(v_mail) else 'k:' || left(coalesce(p_clave, ''), 64) end;
  if v_clave = 'k:' then return 'vacio'; end if;
  if exists (select 1 from public.radio_bloqueados b where b.clave = v_clave) then return 'bloqueado'; end if;
  if exists (select 1 from public.radio_mensajes m where m.clave = v_clave and m.creado > now() - interval '30 seconds') then return 'espera'; end if;
  if (select count(*) from public.radio_mensajes m where m.creado > now() - interval '1 minute') >= 40 then return 'lleno'; end if;
  insert into public.radio_mensajes (nombre, texto, origen, cuenta, clave)
  values (v_nom, v_txt, case when p_origen = 'music' then 'music' else 'web' end, v_mail, v_clave);
  return 'ok';
end $$;

revoke all on function public.enviar_mensaje_radio(text, text, text, text) from public;
grant execute on function public.enviar_mensaje_radio(text, text, text, text) to anon, authenticated;

select true as mensajes_radio_ok;
