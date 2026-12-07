/* Conexión con Supabase.
   Pega aquí los datos de tu proyecto: Supabase → Project Settings → API (o "Connect").
   - url:     "Project URL", por ejemplo https://abcdefghijkl.supabase.co
   - anonKey: la clave "anon" / "public" (o "publishable"). Es PÚBLICA por diseño:
              la seguridad la dan las reglas RLS de supabase/esquema.sql.
   NUNCA pegues aquí la clave "service_role" ni "secret".
   - Los códigos de acceso se comprueban SOLO en Supabase (con límite de intentos):
     la web no guarda ninguna lista ni huellas. Ver supabase/actualizacion-codigos-seguros.sql.
   - celular: true = muestra «Entrar con mi celular» (código por SMS). Antes activa SMS en Supabase
     (ver documentacion/CODIGO_CORREO_Y_SMS.md). Con false solo se entra con correo. */
window.ALDEA_SUPABASE = {
  url: 'https://mjoojcyhejtuypwoyyul.supabase.co',
  anonKey: 'sb_publishable_aKMu71RE4IiWx2Br25ejqA_NzzOPN3T',
  codigosEstaticos: false,
  celular: false
};
