# Pases de la aldea · Cómo activarlos

- **Pase Destello:** **S/ 2** en Perú y **US$ 1.50** desde otros países, por 24 horas.
  Incluye toda la aldea (en vivos incluidos) y descargar hasta **5 videos, 5 libros para colorear y 1 cuento**.
  El cliente lo activa solo, al instante, escribiendo el número de operación de su pago.
- **Pase Mágico Anual:** **S/ 29.90** en Perú, **US$ 9.99** desde otros países y **9,99 €** desde Europa, por 12 meses. Tú lo activas.

## Qué ve cada persona

| Quién | Qué puede hacer |
|---|---|
| Cualquiera, sin cuenta | Buzón de cartas, 25 tarjetas de Navidad, el juego «Regalos en los techos» y el quiz. Cada video se crea 1 vez para verlo (con la marca «Producción original de cubas.ai»), sin descargar ni compartir. «El primer destello» se puede crear con cualquier nombre. |
| Registrado con su correo | 5 horas para probar toda la aldea (en vivos, cuentos, etc.). Gratis: 1 libro para colorear y 1 cuento para descargar, y 3 descargas en total del video «El primer destello» ganando el reto (6 de 10 aciertos). |
| Con Pase Destello | 24 horas de todo, sin marca de agua, y 5 videos + 5 libros + 1 cuento para descargar. |
| Con Pase Mágico | Todo, incluidas las descargas sin límite, durante 12 meses, en cualquier dispositivo donde entre con su correo. |
| Tú (administrador) | Todo, sin vencimiento. |

Los códigos de 6 caracteres que ya vendiste siguen funcionando.

## Pasos para dejarlo funcionando (una sola vez)

### 1. Base de datos
Supabase → **SQL Editor** → New query → pega el contenido de `supabase/actualizacion-pase-magico.sql` → **Run**.
Después, en otra consulta nueva, pega `supabase/actualizacion-pase-destello.sql` → **Run** (debe decir `destello_ok = true`).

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

## Cuando un cliente paga el Pase Destello (S/ 2 · US$ 1.50)

1. El cliente toca **Pagar** y sigue 3 pasos: **paga** (Yape, Plin, Binance, PayPal, Airtm o Takenos),
   **envía su captura** por WhatsApp (te llega con el monto y el método) y **vuelve a escribir el número de operación**
   con su correo. El pase se activa solo, al instante, y la web lo guía: su video → libros para colorear → cuento →
   «¡Felicidades! 24 horas de en vivo» → botón a Santa en vivo.
2. Tú, cuando tengas tiempo: `/admin` → pestaña **Destello** → compara cada número con tu Yape, Binance o PayPal.
   - Si el pago está: **Revisado**.
   - Si no existe: **Anular**. Se corta el pase y ese correo ya no puede activar otro solo (tendrá que escribirte).
3. Un mismo número de operación no se puede usar dos veces.

## Binance Pay
Para cobrar con Binance necesitas tu cuenta verificada (con tu DNI). Tu **Binance Pay ID** sale en la app:
**Pagar → Recibir**, debajo de tu código QR. Ponlo en `pagos-config.js` → `binancePayId`.
Mientras esté vacío, la web muestra tu correo, que también sirve para recibir por Binance Pay.

## Cuando un cliente paga el Pase Mágico Anual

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
