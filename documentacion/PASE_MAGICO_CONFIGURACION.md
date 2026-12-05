# Pase Mágico Anual · Cómo activarlo

Precio: **S/ 19.90** en Perú y **US$ 5.99** desde otros países, por 12 meses.

## Qué ve cada persona

| Quién | Qué puede hacer |
|---|---|
| Cualquiera, sin cuenta | Buzón de cartas, 25 tarjetas de Navidad y el juego «Regalos en los techos». En «La lista de los buenos»: 1 video con nombre y 1 con foto para verlos, sin descargar. |
| Recién registrado con su correo | 2 horas para probar toda la aldea (en vivo, quiz, cuentos, etc.). Descargar sigue pidiendo el pase. |
| Con Pase Mágico | Todo, incluidas las descargas, durante 12 meses, en cualquier dispositivo donde entre con su correo. |
| Tú (administrador) | Todo, sin vencimiento. |

Los códigos de 6 caracteres que ya vendiste siguen funcionando.

## Pasos para dejarlo funcionando (una sola vez)

### 1. Base de datos
Supabase → **SQL Editor** → New query → pega el contenido de `supabase/actualizacion-pase-magico.sql` → **Run**.

### 2. Servicio de correos (obligatorio)
El servicio de correo que trae Supabase de fábrica solo envía unos pocos correos y no sirve para clientes.
1. Crea una cuenta gratuita en **Resend** (resend.com) o **Brevo** (brevo.com).
2. En ese servicio copia los datos **SMTP** (servidor, puerto, usuario y contraseña).
3. Supabase → **Authentication → Emails → SMTP Settings** → activa *Custom SMTP* y pega esos datos.
   La contraseña SMTP solo se escribe ahí, nunca en el código ni en GitHub.

### 3. Correo con el código de 6 números
Supabase → **Authentication → Emails → Templates**. Cambia **dos** plantillas, **Confirm signup**
(la reciben las personas nuevas) y **Magic Link** (la reciben las que ya se registraron), por algo así:

```
<h2>Tu código para entrar a La aldea de Santa</h2>
<p>Escribe este código en la web:</p>
<h1>{{ .Token }}</h1>
<p>Si no lo pediste, ignora este correo.</p>
```

### 4. Dirección de tu web
Supabase → **Authentication → URL Configuration** → en *Site URL* pon la dirección de tu web publicada
y agrégala también en *Redirect URLs*.

### 5. Tu acceso de creador
Entra en la web con **el mismo correo que usas en /admin**. Como ese correo ya está en la tabla `admins`,
verás «👑 Creador» y tendrás todo sin vencimiento.

## Cuando un cliente paga

1. El cliente te manda por WhatsApp su comprobante **y su correo** (el mensaje ya lo trae).
2. Abre `/admin` → pestaña **Pases** → escribe su correo → **Activar pase**.
3. Copia el mensaje que aparece y envíaselo por WhatsApp.
4. El cliente toca **Entrar**, escribe su correo y el código que le llega. Si ya estaba dentro, toca «¿Ya pagaste? Actualizar».

## Videos de ejemplo
Cuando tengas el enlace con tus videos de ejemplo y sus precios, ábrelo en `pagos-config.js`
y pégalo en `ejemplosUrl`. Mientras esté vacío, el botón abre WhatsApp.

## Límite importante
Los candados funcionan en el navegador. Alcanzan para el público en general, pero alguien con
conocimientos técnicos podría saltárselos. Los archivos de video e imágenes siguen siendo públicos en el servidor.
