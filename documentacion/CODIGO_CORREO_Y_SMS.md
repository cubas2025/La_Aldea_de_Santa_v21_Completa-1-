# Código de 6 números por correo y por SMS

La web ya pide el código y lo comprueba. **Qué llega en el correo o en el SMS lo decide Supabase**, así que se configura allá.

## 1. Que el correo traiga el código (y no el botón «Confirmar»)

Supabase usa **dos** plantillas distintas:

- **Confirm sign up**: la primera vez que un correo entra a la aldea.
- **Magic link**: las siguientes veces.

Hay que cambiar **las dos**. En Supabase → **Authentication → Emails → Templates**:

1. Abre **Confirm sign up** → pestaña **Source**. Borra todo y pega esto:

   ```html
   <h2>Tu código para entrar a La aldea de Santa</h2>
   <p>Escribe este código en la web:</p>
   <p style="font-size:32px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
   <p>Vence en 1 hora. Si no lo pediste, ignora este correo.</p>
   ```

   Asunto (Subject): `Tu código para entrar a La aldea de Santa`. Pulsa **Save changes**.
2. Abre **Magic link** y haz lo mismo (mismo texto y asunto). **Save changes**.
3. En **Authentication → Sign In / Providers → Email**, revisa que **Email OTP Length** sea **6** y guarda.

Si el correo trae `{{ .ConfirmationURL }}`, llega el botón «Confirmar». Con `{{ .Token }}` llegan los 6 números.

## 2. Dirección de la web (para que el enlace funcione en cualquier equipo)

Supabase → **Authentication → URL Configuration**:

- **Site URL**: `https://laaldeadesanta.vercel.app`
- **Redirect URLs** → **Add URL**: `https://laaldeadesanta.vercel.app/**`

Si aquí sigue `http://localhost:3000`, el enlace del correo abre una página que no existe, sobre todo en la computadora.

## 3. Entrar con celular (SMS)

Supabase no envía SMS por su cuenta: usa un proveedor que cobra cada mensaje (Twilio, Vonage, MessageBird o Textlocal).

1. Crea una cuenta en **Twilio** (twilio.com). Compra o activa un número que pueda enviar SMS a Perú y a los países de tus clientes.
2. En la consola de Twilio copia **Account SID**, **Auth Token** y tu **número** (o un **Messaging Service SID**).
3. En Supabase → **Authentication → Sign In / Providers → Phone**: actívalo, elige **Twilio** y pega esos datos **directamente allí** (nunca en un chat). Pon **SMS OTP Length = 6** y guarda.
4. En el mismo panel, en **SMS Message**, deja: `Tu código de La aldea de Santa es {{ .Code }}`.
5. Ejecuta `supabase/actualizacion-celular.sql` (paso 16 de `supabase/LEEME.md`).

Mientras el SMS no esté activo, la web le dice al cliente que entre con su correo.

**Cuidado con los costos:** Twilio cobra cada SMS (a Perú cuesta varias veces más que a EE. UU.). Para evitar abusos, en Twilio activa **Geo Permissions** solo para los países donde vendes y pon una alerta o límite de gasto.

## Cómo queda la cuenta

- Con correo: la cuenta es el correo.
- Con celular: la cuenta es el número con código de país, por ejemplo `+51917823560`.
- Correo y celular son cuentas **distintas**: el cliente debe entrar siempre con el mismo que usó al pagar.
- En `/admin` → **Pases** puedes activar el Pase Mágico con un correo o con un celular (`+51…`; si escribes 9 números que empiezan con 9, se toma como Perú).
