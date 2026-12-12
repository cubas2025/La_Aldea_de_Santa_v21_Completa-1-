# Activar Supabase y las llamadas reales

## A. Supabase (buzón privado, contadores en vivo, panel /admin, códigos)

1. Crea un proyecto gratis en https://supabase.com.
2. **SQL Editor → New query**: pega todo `supabase/esquema.sql` y pulsa **Run**.
3. **Authentication → Users → Add user → Create new user**: tu correo y una contraseña segura que elijas tú (marca *Auto Confirm User*).
4. En el SQL Editor ejecuta la última línea del esquema cambiando `TU-CORREO` por ese correo (te convierte en administrador).
5. **Project Settings → API**: copia *Project URL* y la clave *anon / public* en `supabase-config.js` (nunca la *service_role*).
6. Haz push. Abre `https://tu-web/admin` y entra con tu correo y contraseña.
7. **Códigos seguros:** ejecuta `supabase/actualizacion-codigos-seguros.sql` y después el archivo privado `C:\LA ALDEA DE SANTA\codigos-privados\subir-codigos-a-supabase.sql` (tus 1 500 códigos + el de creador). La web ya no guarda ningún código: solo Supabase los comprueba, con límite de intentos. Los códigos nuevos se crean en `/admin` → **Códigos**.

8. **Interruptor «Estoy en vivo»:** ejecuta una vez `supabase/actualizacion-transmision.sql` en el SQL Editor. Luego, en `/admin` → **Transmisión**, enciendes o apagas el cartel «Santa está EN VIVO» con tu usuario de TikTok y el enlace de tu directo de YouTube.

9. **Nombres en vivo · portal mágico:** ejecuta una vez `supabase/actualizacion-nombres-portal.sql` (después de `actualizacion-duende.sql` y `actualizacion-nombres-guardados.sql`). En `/admin` → **Transmisión** → «Nombres en vivo · portal mágico» envías nombres con lugar (salen con la bandera del país), foto + nombre, frases y agradecimientos. La transmisión **Nombres** ya no vuelve al quiz: queda en vivo todo el tiempo.

10. **En vivo «📷 Fotos» (pantalla verde):** ejecuta una vez `supabase/actualizacion-fotos-en-vivo.sql` (crea su propia tabla `fotos_aire` y el espacio de fotos si no existe). En `/admin` → **Transmisión** → «📷 Fotos en vivo» envías foto + nombre: Santa dice «Quién acaba de ingresar es…», el nombre con su voz grabada y «¡Felicidades!…», y la foto aparece en la pantalla verde. Es aparte de la Lista de los buenos y de «Nombres».

11. **Agradecimientos a donadores en «📷 Fotos»:** ejecuta una vez `supabase/actualizacion-fotos-gracias.sql`. En `/admin` → «💝 Fotos en vivo · agradecer a un donador» escribes el nombre y Estelvia lo lee en la transmisión.

12. **Envíos al en vivo «✨ Portal mágico»:** ejecuta una vez `supabase/actualizacion-portal-magico.sql` (tabla `portal_aire`). En `/admin` → «✨ Portal mágico · enviar al en vivo» envías nombres con lugar y una foto opcional; salen antes que los nombres automáticos.

13. **Pase Mágico Anual (entrar con correo, prueba de 2 horas):** ejecuta una vez `supabase/actualizacion-pase-magico.sql` y sigue los pasos de `documentacion/PASE_MAGICO_CONFIGURACION.md` (correo SMTP propio, plantillas con `{{ .Token }}` y dirección de la web). En `/admin` → **Pases** activas el correo de cada cliente que paga.

14. **Ranking del gran reto:** ejecuta una vez `supabase/actualizacion-ranking-quiz.sql`. Cada partida de 10 preguntas suma sus aciertos al ranking (apodo + país con bandera, semanal y de todos los tiempos). También lo usa el «reto para descargar» (8 de 10 libera una descarga). En `/admin` → **Ranking** puedes cambiar o borrar apodos inapropiados.
15. **Pase Destello y descargas por correo:** ejecuta una vez `supabase/actualizacion-pase-destello.sql` (después del paso 13). El cliente paga S/ 2 o US$ 1.50, escribe su número de operación y tiene 24 horas de todo + 5 videos, 5 libros para colorear y 1 cuento para descargar. También cuenta las descargas gratis (1 libro, 1 cuento y 3 videos «El primer destello» en total con el reto). En `/admin` → **Destello** revisas o anulas cada pago.
16. **Entrar con celular (SMS) y código por correo:** ejecuta una vez `supabase/actualizacion-celular.sql` (después del paso 15). Debe salir `celular_ok = true`. Los pasos en Supabase (plantillas del correo, dirección de la web y proveedor de SMS) están en `documentacion/CODIGO_CORREO_Y_SMS.md`.
17. **Pack de los 30 libros para colorear (S/ 5 · US$ 2.99 · 2,99 €):** ejecuta una vez `supabase/actualizacion-pack-colorear.sql` (después del paso 16). Debe salir `pack_ok = true`. El cliente paga, envía su captura y escribe su número de operación: el pack se activa al instante y es para siempre. Lo revisas en `/admin` → **Destello** (sale como «🖍️ Pack 30 libros»).
18. **Quiz Niños (gratis, con ranking en la cinta del en vivo):** ejecuta una vez `supabase/actualizacion-quiz-ninos.sql` (después del paso 14). Debe salir `ninos_ok = true`. Las 1000 preguntas están en `datos/quiz-ninos/*.txt`; si cambias alguna, vuelve a generar `quiz-ninos-data.js` con `python3 herramientas/generar-quiz-ninos.py`.
19. **Cuentos de los niños en el en vivo:** ejecuta una vez `supabase/actualizacion-cuentos-en-vivo.sql`. Debe salir `cuentos_ok = true`.
20. **🌍 Cuentos del mundo (la fila igual en todos los dispositivos):** ejecuta una vez `supabase/actualizacion-cuentos-del-mundo.sql` (después del paso 19). Debe salir `mundo_ok = true`. Cada cuento que un niño transmite con «📡 Transmitir mi cuento en el en vivo» recibe un turno del servidor (3 min 15 s) y se ve en el botón «🌍 Cuentos del mundo» del en vivo, en todas las pantallas al mismo tiempo; entre turnos se cuentan los cuentos clásicos de `cuentos-mundo-data.js` (para agregar más, suma uno a esa lista). Solo se envían nombre, lugar, edad, el número del cuento y la elección (nunca fotos). Para quitar uno de la fila, bórralo en la tabla `cuentos_aire` (Table Editor).
21. **Contador de cuentos creados (sale en la cinta de todos los en vivos):** ejecuta una vez `supabase/actualizacion-contador-cuentos.sql` (después del paso 20). Debe salir `contador_ok = true` y el total. Cuenta niños distintos (nombre + ciudad) que crean su cuento en la web; no guarda el nombre, solo una huella. «🌍 Cuentos del mundo» se puede ver gratis siempre con la cuenta registrada (sin pase, el en vivo se abre solo en ese modo).

## B. Llamadas reales (Cloudflare + Twilio)

1. La web en Cloudflare ya incluye la API `/api/llamadas` (`worker/index.mjs`).
2. En Cloudflare → tu Worker → **Settings → Variables and Secrets**, agrega como **Secret**:
   - `TWILIO_ACCOUNT_SID`
   - `TWILIO_AUTH_TOKEN`
   - `TWILIO_PHONE_NUMBER` (formato +15551234567)
   - `CALL_ACCESS_CODE` (16 o más caracteres; se pide en la web antes de llamar)
3. Si la web también está en Vercel: agrega la variable `ALLOWED_ORIGINS` con tu dominio de Vercel y pon la URL del Worker en `calls-config.js`.
4. Comprueba `https://tu-dominio-de-cloudflare/api/llamadas/ready` → debe decir `"enabled": true`.

La llamada suena siempre: duende → Santa 1 → Santa 2 (`call-sequence.mjs`). Para cambiar un audio, reemplaza el archivo en `assets/llamadas/` con el mismo nombre.

## 👀 Conectados al en vivo

Ejecuta `actualizacion-conectados-en-vivo.sql` (una vez) para que el en vivo muestre cuántas personas ven la Programación y el Panel del creador muestre quiénes son. Necesita antes `actualizacion-celular.sql`.

## 🎙 Turnos de locutores

Ejecuta `actualizacion-turnos.sql` (después de `actualizacion-locutores.sql`) para que solo un locutor tenga el mando de la radio a la vez y para usar el horario «📅 Turnos de los locutores» de la consola. El archivo se prueba solo: si algo falla, no cambia nada. Al final debe salir `turnos_ok = true`.
