-- =====================================================================
-- 📻 ACTIVAR LA RADIO COMPLETA: mensajes del público + locutores + turnos, en un solo archivo
-- Supabase → SQL Editor → New query → pega TODO este archivo → Run. Se puede ejecutar más de una vez.
-- Si algo falla, no cambia nada. Al final debe salir turnos_ok = true.
-- (Une actualizacion-mensajes-radio.sql, actualizacion-locutores.sql y actualizacion-turnos.sql.)
-- =====================================================================
begin;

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


-- =====================================================================
-- Actualización: «🎙 Locutores» con los 10 Pases Mágicos de regalo
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- Ejecútalo DESPUÉS de actualizacion-radio-en-vivo.sql y actualizacion-mensajes-radio.sql.
--
-- Quien activó con su correo uno de los 10 «Pases Mágicos de regalo · de por vida» es locutor:
--   · abre la Consola del presentador, sale al aire con la radio y lee los mensajes del público;
--   · NO entra al Panel del creador ni a /admin (pases, clientes, códigos, ventas).
-- Si desactivas su pase en el panel, deja de ser locutor al instante.
-- =====================================================================

create or replace function public.es_locutor() returns boolean
language sql stable security definer set search_path = public as $$
  select public.es_admin() or exists (
    select 1
      from public.codigos_cuenta k
      join public.codigos_acceso c on c.codigo = k.codigo
     where c.activo
       and c.paquete = 'Pase Mágico de regalo · de por vida'
       and lower(k.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
       and coalesce(auth.jwt() ->> 'email', '') <> ''
  );
$$;
revoke all on function public.es_locutor() from public;
grant execute on function public.es_locutor() to anon, authenticated;

-- La radio: el locutor solo cambia las columnas de la radio (nada más de la transmisión).
create or replace function public.radio_estado(p_sesion text, p_titulo text, p_hasta timestamptz, p_video boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_locutor() then raise exception 'Solo el creador o un locutor puede transmitir la radio.'; end if;
  update public.transmision
     set radio_sesion = left(coalesce(p_sesion, ''), 128),
         radio_titulo = left(coalesce(p_titulo, ''), 600),
         radio_hasta  = case when p_hasta is null then null else least(p_hasta, now() + interval '5 minutes') end,
         radio_video  = coalesce(p_video, false)
   where id = 1;
end $$;
revoke all on function public.radio_estado(text, text, timestamptz, boolean) from public;
grant execute on function public.radio_estado(text, text, timestamptz, boolean) to authenticated;

-- 💬 Mensajes a la radio: también los lee y modera el locutor.
do $$ begin
  if to_regclass('public.radio_mensajes') is not null then
    execute 'drop policy if exists "admin lee mensajes radio" on public.radio_mensajes';
    execute 'create policy "admin lee mensajes radio" on public.radio_mensajes for select to authenticated using (public.es_locutor())';
    execute 'drop policy if exists "admin marca mensajes radio" on public.radio_mensajes';
    execute 'create policy "admin marca mensajes radio" on public.radio_mensajes for update to authenticated using (public.es_locutor()) with check (public.es_locutor())';
  end if;
  if to_regclass('public.radio_bloqueados') is not null then
    execute 'drop policy if exists "admin bloqueados radio" on public.radio_bloqueados';
    execute 'create policy "admin bloqueados radio" on public.radio_bloqueados for all to authenticated using (public.es_locutor()) with check (public.es_locutor())';
  end if;
  -- «📺 Mostrar»: el locutor puede pasar un mensaje a la cinta 📜 EN VIVO
  if to_regclass('public.franja_en_vivo') is not null then
    execute 'drop policy if exists "locutor envia franja" on public.franja_en_vivo';
    execute 'create policy "locutor envia franja" on public.franja_en_vivo for insert to authenticated with check (public.es_locutor())';
  end if;
end $$;


-- =====================================================================
-- Actualización: «🎙 Turnos de locutores» · un solo mando para la radio
-- Supabase → SQL Editor → New query → pega este archivo → Run. Se puede ejecutar más de una vez.
-- Ejecútalo DESPUÉS de actualizacion-locutores.sql. Al final debe salir turnos_ok = true.
--
--   · Solo transmite quien tiene el mando: dos locutores ya no se pisan ni se apagan entre sí.
--   · El mando se toma si está libre, si te lo ceden, si es tu turno, o si eres el creador.
--   · Los horarios se guardan en hora de Perú; la consola los muestra en la hora de cada locutor.
--   · Los correos de los locutores solo los ve el creador.
-- =====================================================================
create table if not exists public.radio_mando (
  id         int primary key default 1 check (id = 1),
  correo     text not null default '',
  nombre     text not null default '',
  sesion     text not null default '',
  desde      timestamptz,
  visto      timestamptz,
  sig_correo text not null default '',
  sig_nombre text not null default '',
  sig_visto  timestamptz,
  sig_acepta boolean not null default false
);
insert into public.radio_mando (id) values (1) on conflict (id) do nothing;

create table if not exists public.radio_turnos (
  id       bigint generated always as identity primary key,
  correo   text not null,
  nombre   text not null,
  programa text not null default '',
  dias     int[] not null,          -- 0 = domingo … 6 = sábado (día en que empieza, hora de Perú)
  inicio   time not null,
  fin      time not null,           -- si es menor o igual que inicio, termina al día siguiente
  creado   timestamptz not null default now()
);

alter table public.radio_mando  enable row level security;   -- sin permisos directos: solo con las funciones de abajo
alter table public.radio_turnos enable row level security;
revoke all on public.radio_mando  from anon, authenticated;
revoke all on public.radio_turnos from anon, authenticated;
grant select, insert, delete on public.radio_turnos to authenticated;
drop policy if exists "admin turnos radio" on public.radio_turnos;
create policy "admin turnos radio" on public.radio_turnos for all to authenticated using (public.es_admin()) with check (public.es_admin());

create or replace function public.radio_yo() returns text
language sql stable set search_path = public as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

-- Cada vez que toca un turno, del día anterior a los próximos 7 días
create or replace function public.radio_agenda()
returns table (correo text, nombre text, programa text, empieza timestamptz, termina timestamptz)
language sql stable security definer set search_path = public as $$
  select t.correo, t.nombre, t.programa,
         (d.dia + t.inicio) at time zone 'America/Lima',
         (d.dia + t.fin + case when t.fin <= t.inicio then interval '1 day' else interval '0' end) at time zone 'America/Lima'
    from public.radio_turnos t
   cross join lateral (
     select ((now() at time zone 'America/Lima')::date + g.n) as dia from generate_series(-1, 7) as g(n)
   ) d
   where extract(dow from d.dia)::int = any (t.dias);
$$;
revoke all on function public.radio_agenda() from public, anon, authenticated;

create or replace function public.radio_nombre(p_titulo text) returns text
language plpgsql immutable set search_path = public as $$
begin
  return left(coalesce(nullif(p_titulo::jsonb ->> 'l', ''), 'Locutor'), 40);
exception when others then return 'Locutor';
end $$;

-- Latido de la radio (misma función de antes, ahora respeta el mando). La hora la pone el servidor.
create or replace function public.radio_estado(p_sesion text, p_titulo text, p_hasta timestamptz, p_video boolean)
returns void language plpgsql security definer set search_path = public as $$
declare m public.radio_mando; libre boolean; ses text := left(coalesce(p_sesion, ''), 128);
begin
  if not public.es_locutor() then raise exception 'Solo el creador o un locutor puede transmitir la radio.'; end if;
  select * into m from public.radio_mando where id = 1 for update;
  libre := m.sesion = '' or m.visto is null or m.visto < now() - interval '60 seconds';

  if p_hasta is null or ses = '' then           -- terminar: solo apaga lo suyo
    if not libre and not (m.correo = public.radio_yo() and (ses = '' or ses = m.sesion)) then return; end if;
    update public.transmision set radio_sesion = '', radio_hasta = null, radio_video = false where id = 1;
    update public.radio_mando set correo = '', nombre = '', sesion = '', desde = null, visto = null where id = 1;
    return;
  end if;

  if not libre and m.sesion <> ses then raise exception 'OCUPADO: % está al aire.', m.nombre; end if;
  update public.transmision
     set radio_sesion = ses, radio_titulo = left(coalesce(p_titulo, ''), 600),
         radio_hasta = now() + interval '60 seconds', radio_video = coalesce(p_video, false)
   where id = 1;
  update public.radio_mando
     set correo = public.radio_yo(), nombre = public.radio_nombre(p_titulo), sesion = ses, visto = now(),
         desde = case when m.sesion = ses then coalesce(m.desde, now()) else now() end
   where id = 1;
end $$;

-- Tomar el mando. Devuelve {ok} o {ok:false, quien}.
create or replace function public.radio_tomar(p_sesion text, p_titulo text, p_video boolean, p_forzar boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare m public.radio_mando; yo text := public.radio_yo(); ses text := left(coalesce(p_sesion, ''), 128); puede boolean;
begin
  if not public.es_locutor() then raise exception 'Solo el creador o un locutor puede transmitir la radio.'; end if;
  if ses = '' or yo = '' then raise exception 'Datos no válidos.'; end if;
  select * into m from public.radio_mando where id = 1 for update;
  puede := m.sesion = '' or m.visto is null or m.visto < now() - interval '60 seconds'
    or m.correo = yo
    or (m.sig_acepta and m.sig_correo = yo)
    or (coalesce(p_forzar, false) and public.es_admin())
    or (exists (select 1 from public.radio_agenda() a where a.correo = yo and a.empieza <= now() and a.termina > now())
        and not exists (select 1 from public.radio_agenda() a where a.correo = m.correo and a.empieza <= now() and a.termina > now()));
  if not puede then return jsonb_build_object('ok', false, 'quien', m.nombre); end if;
  update public.transmision
     set radio_sesion = ses, radio_titulo = left(coalesce(p_titulo, ''), 600),
         radio_hasta = now() + interval '60 seconds', radio_video = coalesce(p_video, false)
   where id = 1;
  update public.radio_mando
     set correo = yo, nombre = public.radio_nombre(p_titulo), sesion = ses, desde = now(), visto = now(),
         sig_correo = case when m.sig_correo = yo then '' else m.sig_correo end,
         sig_nombre = case when m.sig_correo = yo then '' else m.sig_nombre end,
         sig_visto  = case when m.sig_correo = yo then null else m.sig_visto end,
         sig_acepta = false
   where id = 1;
  return jsonb_build_object('ok', true);
end $$;

-- Ver la mesa y avisar: 'ver' · 'pedir' (estoy listo) · 'cancelar' · 'ceder' (que entre quien espera)
create or replace function public.radio_mesa(p_accion text default 'ver', p_nombre text default '', p_sesion text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare m public.radio_mando; yo text := public.radio_yo(); esp boolean; viva boolean; tn record; sg record;
begin
  if not public.es_locutor() then raise exception 'Solo para locutores.'; end if;
  select * into m from public.radio_mando where id = 1 for update;
  esp := m.sig_correo <> '' and m.sig_visto > now() - interval '20 seconds';
  if p_accion = 'pedir' and yo <> '' and (not coalesce(esp, false) or m.sig_correo = yo) then
    update public.radio_mando
       set sig_acepta = (sig_acepta and sig_correo = yo), sig_correo = yo,
           sig_nombre = left(coalesce(nullif(trim(p_nombre), ''), 'Locutor'), 40), sig_visto = now()
     where id = 1;
  elsif p_accion = 'cancelar' and m.sig_correo = yo then
    update public.radio_mando set sig_correo = '', sig_nombre = '', sig_visto = null, sig_acepta = false where id = 1;
  elsif p_accion = 'ceder' and coalesce(esp, false) and m.sesion <> '' and m.sesion = p_sesion then
    update public.radio_mando set sig_acepta = true where id = 1;
  end if;

  select * into m from public.radio_mando where id = 1;
  esp := coalesce(m.sig_correo <> '' and m.sig_visto > now() - interval '20 seconds', false);
  viva := coalesce(m.sesion <> '' and m.visto > now() - interval '60 seconds', false);
  select a.* into tn from public.radio_agenda() a where a.empieza <= now() and a.termina > now()
   order by (a.correo = yo) desc, a.empieza desc limit 1;
  select a.* into sg from public.radio_agenda() a where a.empieza > now() order by a.empieza limit 1;
  return jsonb_build_object(
    'ahora', now(), 'admin', public.es_admin(),
    'mando', case when viva then jsonb_build_object('nombre', m.nombre, 'desde', m.desde, 'mio', m.correo = yo, 'sesion', m.sesion) end,
    'espera', case when esp then jsonb_build_object('nombre', m.sig_nombre, 'mio', m.sig_correo = yo, 'acepta', m.sig_acepta) end,
    'turno', case when tn.empieza is not null then jsonb_build_object('nombre', tn.nombre, 'programa', tn.programa, 'termina', tn.termina, 'mio', tn.correo = yo) end,
    'sigue', case when sg.empieza is not null then jsonb_build_object('nombre', sg.nombre, 'programa', sg.programa, 'empieza', sg.empieza, 'mio', sg.correo = yo) end);
end $$;

-- Horario completo para todos los locutores (el correo solo lo recibe el creador)
create or replace function public.radio_horario()
returns table (id bigint, nombre text, programa text, dias int[], inicio text, fin text, mio boolean, correo text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.es_locutor() then raise exception 'Solo para locutores.'; end if;
  return query select t.id, t.nombre, t.programa, t.dias, to_char(t.inicio, 'HH24:MI'), to_char(t.fin, 'HH24:MI'),
                      t.correo = public.radio_yo(), case when public.es_admin() then t.correo else '' end
                 from public.radio_turnos t order by t.inicio, t.id;
end $$;

-- Correos con Pase Mágico de locutor activo (solo el creador)
create or replace function public.radio_locutores() returns table (correo text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.es_admin() then raise exception 'Solo el creador.'; end if;
  return query select distinct x.c from (
    select lower(k.email)::text as c from public.codigos_cuenta k join public.codigos_acceso a on a.codigo = k.codigo
     where a.activo and a.paquete = 'Pase Mágico de regalo · de por vida'
    union select public.radio_yo()) x where x.c <> '' order by 1;
end $$;

revoke all on function public.radio_yo() from public, anon;
revoke all on function public.radio_nombre(text) from public, anon;
revoke all on function public.radio_estado(text, text, timestamptz, boolean) from public, anon;
revoke all on function public.radio_tomar(text, text, boolean, boolean) from public, anon;
revoke all on function public.radio_mesa(text, text, text) from public, anon;
revoke all on function public.radio_horario() from public, anon;
revoke all on function public.radio_locutores() from public, anon;
grant execute on function public.radio_yo() to authenticated;
grant execute on function public.radio_estado(text, text, timestamptz, boolean) to authenticated;
grant execute on function public.radio_tomar(text, text, boolean, boolean) to authenticated;
grant execute on function public.radio_mesa(text, text, text) to authenticated;
grant execute on function public.radio_horario() to authenticated;
grant execute on function public.radio_locutores() to authenticated;

-- ---------- Autoprueba ----------
-- Simula un relevo entre dos locutores y lo deshace. Si algo no sale bien, se cancela TODO el archivo y la radio queda como estaba.
do $$
declare adm uuid; r jsonb; s text; h timestamptz;
begin
  select user_id into adm from public.admins limit 1;
  if adm is null then raise notice 'Sin administrador: se omite la autoprueba.'; return; end if;
  begin
    delete from public.radio_turnos;
    update public.radio_mando set correo = '', nombre = '', sesion = '', desde = null, visto = null, sig_correo = '', sig_nombre = '', sig_visto = null, sig_acepta = false where id = 1;
    -- A sale al aire
    perform set_config('request.jwt.claims', jsonb_build_object('sub', adm, 'email', 'a@prueba.test', 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', adm::text, true);
    r := public.radio_tomar('sesion-a', '{"l":"Ana"}', false, false);
    if not (r ->> 'ok')::boolean then raise exception 'Prueba 1: el mando libre no se pudo tomar'; end if;
    perform public.radio_estado('sesion-a', '{"l":"Ana"}', now(), false);
    -- B espera y no puede entrar ni apagar a A
    perform set_config('request.jwt.claims', jsonb_build_object('sub', adm, 'email', 'b@prueba.test', 'role', 'authenticated')::text, true);
    r := public.radio_mesa('pedir', 'Beto', '');
    if r -> 'mando' ->> 'nombre' <> 'Ana' or not (r -> 'espera' ->> 'mio')::boolean then raise exception 'Prueba 2: la mesa no muestra bien el mando'; end if;
    r := public.radio_tomar('sesion-b', '{"l":"Beto"}', false, false);
    if (r ->> 'ok')::boolean then raise exception 'Prueba 3: B entró sin permiso'; end if;
    perform public.radio_estado('sesion-b', '', null, false);
    select radio_sesion, radio_hasta into s, h from public.transmision where id = 1;
    if s <> 'sesion-a' or h is null then raise exception 'Prueba 4: B apagó a A'; end if;
    begin
      perform public.radio_estado('sesion-b', '{"l":"Beto"}', now(), false);
      raise exception 'Prueba 5: B pisó a A';
    exception when others then if sqlerrm not like 'OCUPADO%' then raise; end if;
    end;
    -- A le pasa el mando a B
    perform set_config('request.jwt.claims', jsonb_build_object('sub', adm, 'email', 'a@prueba.test', 'role', 'authenticated')::text, true);
    perform public.radio_mesa('ceder', '', 'sesion-a');
    perform set_config('request.jwt.claims', jsonb_build_object('sub', adm, 'email', 'b@prueba.test', 'role', 'authenticated')::text, true);
    r := public.radio_tomar('sesion-b', '{"l":"Beto"}', false, false);
    select radio_sesion into s from public.transmision where id = 1;
    if not (r ->> 'ok')::boolean or s <> 'sesion-b' then raise exception 'Prueba 6: no entró con el mando cedido'; end if;
    -- A entra en su turno aunque no se lo cedan
    insert into public.radio_turnos (correo, nombre, dias, inicio, fin)
    values ('a@prueba.test', 'Ana', '{0,1,2,3,4,5,6}', ((now() at time zone 'America/Lima') - interval '1 hour')::time, ((now() at time zone 'America/Lima') + interval '1 hour')::time);
    perform set_config('request.jwt.claims', jsonb_build_object('sub', adm, 'email', 'a@prueba.test', 'role', 'authenticated')::text, true);
    r := public.radio_mesa('ver', '', '');
    if not (r -> 'turno' ->> 'mio')::boolean or r -> 'sigue' is null then raise exception 'Prueba 7: el turno no se ve'; end if;
    r := public.radio_tomar('sesion-a2', '{"l":"Ana"}', false, false);
    if not (r ->> 'ok')::boolean then raise exception 'Prueba 8: no entró en su turno'; end if;
    perform * from public.radio_horario();
    perform * from public.radio_locutores();
    -- A termina y la radio queda libre
    perform public.radio_estado('sesion-a2', '', null, false);
    select radio_sesion into s from public.transmision where id = 1;
    if s <> '' then raise exception 'Prueba 9: no terminó'; end if;
    raise exception 'PRUEBA_OK';
  exception when others then if sqlerrm <> 'PRUEBA_OK' then raise; end if;   -- deshace todo lo de la prueba
  end;
end $$;

commit;
notify pgrst, 'reload schema';
select true as turnos_ok;
