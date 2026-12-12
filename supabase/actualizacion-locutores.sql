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

select true as locutores_ok;
