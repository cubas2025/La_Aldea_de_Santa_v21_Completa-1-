-- ============================================================
-- Códigos de acceso seguros (ejecútalo UNA vez en Supabase → SQL Editor → Run).
-- Después ejecuta el archivo PRIVADO de tu PC:
--   C:\LA ALDEA DE SANTA\codigos-privados\subir-codigos-a-supabase.sql
-- (sube tus 1 500 códigos y el de creador; los que ya existan no se tocan).
--
-- Qué cambia:
--   1. Los códigos solo existen en Supabase: la web ya no publica ninguna lista ni huellas.
--   2. Límite de intentos: 8 códigos equivocados en 15 minutos desde la misma conexión
--      bloquean esa conexión 15 minutos; y si llegan más de 300 errores por minuto en total
--      (ataque desde muchas conexiones) se frena todo durante ese minuto.
--      Así nadie puede probar millones de combinaciones para adivinar uno.
--   3. Se acepta el código de creador (tipo 9) y el enlace secreto de creador.
--   4. verificar_codigo: el panel de creador comprueba un código sin gastar usos (solo administradores).
-- ============================================================

-- Tipos 1-6 (paquetes y pase) y 9 (creador); códigos de 6 a 32 letras/números (el enlace de creador es largo).
alter table public.codigos_acceso drop constraint if exists codigos_acceso_tipo_check;
alter table public.codigos_acceso add constraint codigos_acceso_tipo_check check (tipo in (1, 2, 3, 4, 5, 6, 9));
alter table public.codigos_acceso drop constraint if exists codigos_acceso_codigo_check;
alter table public.codigos_acceso add constraint codigos_acceso_codigo_check check (codigo ~ '^[A-Z0-9]{6,32}$');

-- Registro de intentos fallidos (nadie lo puede leer desde la web: RLS sin políticas).
create table if not exists public.intentos_codigo (
  id     bigserial primary key,
  ip     text not null,
  creado timestamptz not null default now()
);
create index if not exists intentos_codigo_ip_creado on public.intentos_codigo (ip, creado);
create index if not exists intentos_codigo_creado on public.intentos_codigo (creado);
alter table public.intentos_codigo enable row level security;
revoke all on public.intentos_codigo from anon, authenticated;

-- Conexión de quien llama (Supabase la recibe en las cabeceras de la petición).
create or replace function public.ip_cliente() returns text
language sql stable as $$
  select nullif(btrim(split_part(coalesce(
           (nullif(current_setting('request.headers', true), '')::json) ->> 'cf-connecting-ip',
           (nullif(current_setting('request.headers', true), '')::json) ->> 'x-forwarded-for',
           ''), ',', 1)), '');
$$;
revoke all on function public.ip_cliente() from public;

-- Canjear un código: devuelve el tipo (1-6 o 9) o null. Cada código sirve en hasta "max_usos" dispositivos.
create or replace function public.canjear_codigo(p_codigo text)
returns smallint language plpgsql security definer set search_path = public as $$
declare
  v_tipo   smallint;
  v_ip     text := public.ip_cliente();
  v_codigo text := upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if v_ip is not null and (select count(*) from public.intentos_codigo
                            where ip = v_ip and creado > now() - interval '15 minutes') >= 8 then
    raise exception 'demasiados_intentos';
  end if;
  if (select count(*) from public.intentos_codigo where creado > now() - interval '1 minute') >= 300 then
    raise exception 'demasiados_intentos';
  end if;

  update public.codigos_acceso
     set usos = usos + 1, ultimo_uso = now()
   where codigo = v_codigo and activo and usos < max_usos
  returning tipo into v_tipo;

  if v_tipo is null then
    insert into public.intentos_codigo (ip) values (coalesce(v_ip, 'desconocida'));
    if random() < 0.02 then
      delete from public.intentos_codigo where creado < now() - interval '1 day';
    end if;
  end if;
  return v_tipo;
end $$;
revoke all on function public.canjear_codigo(text) from public;
grant execute on function public.canjear_codigo(text) to anon, authenticated;

-- Comprobar un código sin gastar usos: solo para administradores (sesión de /admin).
create or replace function public.verificar_codigo(p_codigo text)
returns smallint language sql stable security definer set search_path = public as $$
  select case when public.es_admin() then
    (select tipo from public.codigos_acceso
      where codigo = upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g')) and activo)
  end;
$$;
revoke all on function public.verificar_codigo(text) from public;
grant execute on function public.verificar_codigo(text) to authenticated;

-- Comprobación: debe mostrar codigos_seguros_ok = true.
select to_regprocedure('public.verificar_codigo(text)') is not null
   and to_regclass('public.intentos_codigo') is not null as codigos_seguros_ok;
