# CUBAS TV · La aldea mágica — instrucciones para continuar el proyecto

Claude lee este archivo al empezar cada sesión. Resume cómo está hecha la app, cómo se publica y las decisiones
que tomó el creador. **Respeta estas decisiones**: no las cambies sin que el creador lo pida.

## 1. Cómo trabajar con el creador
- **Responde siempre en español**, claro y paso a paso. El creador no es programador: explica qué tocar y dónde, sin jerga.
- Antes de un trabajo grande, **da tu recomendación y confirma que entendiste**. El creador lo pide expresamente.
- **Publica cada cambio** y **avisa cuando Cloudflare termine** (ver sección 3). El creador lo exige.
- Nunca pidas claves, códigos ni datos de tarjeta en el chat. Las claves van en Cloudflare o Supabase, nunca en el código.
- La música propia del creador la hizo él con un servicio de pago: **se agrega, nunca se reemplaza ni se objeta**.
- No escribas nombres de modelos de IA en commits ni en archivos del repositorio.

## 2. Qué es la app
- **CUBAS TV** es la marca principal: naranja `#ff7a3d`, blanco y carbón `#15120f`. Logo en `assets/marca/` (`cubastv.svg`, `cubastv-icono.svg`, `app-*.png`).
  «La aldea mágica» (Navidad) es uno de sus canales.
- Web estática (HTML + JS sin frameworks), publicada como **Cloudflare Worker con archivos estáticos**:
  https://la-aldea-magica.cubas26.workers.dev/
- Base de datos y cuentas: **Supabase** (`supabase-config.js` tiene la URL y la clave pública anon, que es pública a propósito).
- Servidor: `worker/index.mjs` (API `/api/...`) y `worker/flujo.mjs` (Durable Object `RadioFlujo` de la radio).

## 3. Publicar (flujo obligatorio)
1. Trabaja en la rama asignada a la sesión. Primero ejecuta `git pull --ff-only origin main`.
2. Haz commit y push a esa rama, y luego a `main`: `git push origin HEAD:main`, con fast-forward. Si `main` avanzó, fusiónalo antes. Nunca uses force push.
3. **Cloudflare Workers Builds publica `main` solo**, en unos 6 a 9 minutos. Revisa el resultado con:
   `gh api repos/cubas2025/La_Aldea_de_Santa_v21_Completa-1-/commits/<sha>/check-runs` y mira **solo** el que se llama
   `Workers Builds: la-aldea-magica`. Ojo: «Vercel Preview Comments» sale «success» al instante y NO es Cloudflare.
   Si llegan varios cambios seguidos, Cloudflare puede saltarse los intermedios. **Antes de avisar que está publicado, abre el sitio**
   (`curl https://la-aldea-magica.cubas26.workers.dev/...`) y confirma que ya trae el cambio.
4. Al cambiar un `.js` o `.css`, **sube su versión** en el HTML que lo carga (`archivo.js?v=...`) para que los navegadores no usen la copia vieja.
   Las apps instaladas usan `sw.js` (caché `cubastv-app-vN`) y `music-sw.js` (`cubastv-music-vN`).
5. Lo que **no se publica** está en `.assetsignore`: `supabase/`, `worker/`, `material/`, `herramientas/`, `videos/libros`, los originales pesados y este archivo.
   Cloudflare no acepta archivos de más de 25 MB.
6. Prueba local: `python3 -m http.server 8765` más Playwright. Los errores 403 de Supabase en local son normales.

## 4. Mapa de la app
| Página | Qué es |
|---|---|
| `index.html` + `app.js`, `pages.js`, `content.js` | La aldea: cuentos, quiz, colorear, tarjetas, cartas a Santa, en vivo, Mi cuenta |
| `index.html#saludos` | **Saludos de Santa**: una sola página que junta y ordena todos los saludos (video con nombre, con foto, niños buenos, llamadas, tarjetas, pedido especial). Cada tarjeta lleva a la página de siempre; miniaturas en `assets/saludos/`. Los enlaces antiguos siguen funcionando. Las invitaciones van aparte |
| `index.html#invitaciones` + `invitaciones/` | **Invitaciones interactivas**: la app del creador tal cual (741 diseños, películas del leoncito, Sofía, Nieve, Energía y K-Pop, y videos de cuento, más 5 hechas aquí con videos del creador: `cachorros`, `camionetas`, `estrellas`, `princesa` y `castillo`, que comparten el motor `invitaciones/fiesta/fiesta.js`). Los originales están en el repositorio privado `cubas2025/Invitaciones-Interactivas` (carpeta `web`; los videos grandes en trozos dentro de `partes/<código>/`, que se unen en orden). No cambiar su diseño ni su contenido. La narración con el Clonador solo funciona en la PC del creador. Por pedido del creador, `cuento.html` narra también con **las voces del quiz** (todas las del navegador en español): `invitaciones/cuento-voces.js`; para que queden en el video se graba el sonido de la PC con «Compartir audio del sistema» (solo computadora). Ese cambio está aquí, no en el repositorio privado. `invitaciones/pantalla.js` hace que las 10 películas llenen toda la pantalla del celular (se dibujan con la forma de cada pantalla, sin franjas ni textos cortados). Miniaturas en `assets/invitaciones/` |
| `tv.html` | Portada de CUBAS TV (la app instalada abre aquí) · `app.webmanifest`, `instalar.js`, `sw.js` |
| `en-vivo-youtube.html` / `en-vivo-vertical.html` + `yt-live.js`, `live-data.js`, `programacion.js` | El canal en vivo 24 h (16:9 y 9:16), con quiz, cuentos, música, Laponia, cinta y radio |
| `live.js` | El en vivo dentro de la aldea (Programación) |
| `tele.html` + `tele.js`, `tele/` | Versión liviana para TV box y navegadores antiguos (Chrome 51+): un mapa plano, un solo video y un solo audio. `tele.js` va en JavaScript antiguo a propósito. Muestra el **canal completo** en un marco (`en-vivo-tele.html` + `tele/canal/`, generados: no se editan) y la Entrega de regalos en versión propia. **Si cambias `en-vivo-youtube.html`, `yt-live.js`, `yt-live.css` o cualquier archivo que cargue, ejecuta `sh herramientas/tele_canal.sh`** (necesita esbuild). Si cambias `programacion.js` o `regalos-musica.js`, ejecuta `sh herramientas/tele_build.sh`. Reproduce videos; en el menú (OK) se puede pasar a **fotos** (`tele/fotos/`, se sacan con `sh herramientas/tele_fotos.sh`) si un equipo deja el video en negro. En la tele la hora se corrige con la del servidor (`TELE_DESF`), la radio cambia sola de reproductor si queda muda (`oyenteT` en `radio-flujo.js`) y el menú (OK) dice si llega la consola. Prueba con `tele?hora=2026-12-24T04:10`. `index.html` y `tv.html` mandan aquí a los navegadores anteriores a Chrome 80 |
| `android-tv/` → `tele.apk` | App para Android TV y TV box: abre `/tele?app=1` a pantalla completa. Se compila con `android-tv/compilar.sh`; la llave de firma está en el Google Drive del creador (carpeta «CUBAS TV · Privado (no compartir)», `llave-app-tv-PRIVADO.zip`) y nunca se sube aquí. Solo hay que recompilar si cambia la app misma, no la web |
| `consola.html` + `consola.js`, `radio-consola.js`, `realizacion.js`, `peliculas.js`, `grabador.js`, `turnos.js`, `radio-inbox.js` | Consola del creador y los locutores: radio, cámaras, películas, grabación de videos, mensajes |
| `admin.html` + `admin.js` | Panel del creador: pases, códigos, locutores, nombres al aire |
| `locutor.html` + `locutor-movil.js` | Consola de radio para celular |
| `music.html` + `music*.js` | CUBASTV Music, independiente: reproductor, modo transparente, grabar, escuchar la radio |
| `fe.html` + `fe.js`, `fe.css` | **El Poder de la Fe**: en vivo de la serie bíblica (sección 7) |
| `enlaces.html`, `abrir-directo.js` | Enlaces para TikTok e Instagram (abre en Chrome o Safari) |
| `aldea-cuenta.js`, `aldea-db.js`, `aldea-pay.js` | Cuentas, acceso al servidor y pases |
| `efectos.js`, `efectos-web.js` | Efectos de radionovela (BBC + Pixabay en `assets/en-vivo/efectos/`) |

**Accesos:**
- El creador se verifica en el servidor con `es_admin`. Úsalo así: `ALDEA_DB.adminVerified()` (sesión de /admin) y `ALDEA_DB.creadorVerified()` (sesión de /admin o de la cuenta).
- Los locutores son correos autorizados en /admin.
- Los pases son pagados o de regalo «de por vida», atados a un correo.
- La prueba gratis dura 5 horas.
- **Días gratis** (`gratis-hoy.js`): del 24-12-2026 a las 12:00 am al 25-12-2026 a las 11:59 pm de Perú, todo es gratis sin registro, menos los libros para colorear. Se activa y se apaga solo con la hora del servidor.
- Editar `localStorage` no da acceso: todo lo confirma el servidor.

## 5. Reglas de contenido (decididas por el creador)
- **Horarios del canal:**
  - cuentos de 7 a 8 pm;
  - estreno literario a las 8:15 pm;
  - terror de 9 a 10 pm;
  - «Relatos de misterio: abre tu mente» de 1 a 3 am.
  - Es hora de Perú.
  - Nada de miedo en el horario de niños.
- No escribas «solo adultos» ni «estén atentos». Usa un lenguaje técnico y misterioso.
- **Las canciones con voz (coros) suenan solo en Música · Laponia**, nunca en cuentos ni en el quiz.
- Los efectos de miedo, solo en terror y misterio. Los efectos siempre van bajitos, para que **no tapen la voz**.
- Una sola cinta en pantalla. Los nombres o frases enviados desde /admin salen ahí; si no hay ninguno, sale publicidad del canal.
- Los textos que no son de la Biblia (Jaser, Enoc, apócrifos) **siempre se presentan como tales**.

## 6. Supabase y Cloudflare
- **SQL:** cada `supabase/actualizacion-*.sql` se ejecuta **una sola vez** en el SQL Editor de Supabase. Todos los publicados hasta hoy ya están ejecutados.
  Si agregas uno nuevo, debe terminar con un `select ... as <algo>_ok`, y avisa al creador que lo ejecute.
  Todas las tablas tienen RLS, y las funciones son `security definer` con `search_path` fijo.
- **Claves en Cloudflare** (Worker → Settings → Variables and secrets, tipo Secret). Solo los nombres:
  - `RT_APP_ID`, `RT_APP_TOKEN` (radio Realtime);
  - `SUPABASE_URL`, `SUPABASE_ANON_KEY`;
  - `YT_API_KEY`;
  - `TWILIO_*`, `CALL_ACCESS_CODE`, `MAX_CALL_SECONDS`;
  - `PUBLIC_ORIGIN`, `ALLOWED_ORIGINS`.
- **Seguridad que ya está puesta:**
  - las cabeceras de `_headers`;
  - la librería de Supabase servida desde `vendor/`;
  - las conexiones de la radio firmadas (`firma`);
  - el límite de mensajes y el filtro.
- **Pendiente:** el contenido de pago se arma en el navegador, así que no está blindado al 100 %. Se decidió dejarlo así.

## 7. El Poder de la Fe · «La Gran Historia» (serie bíblica)
- **Qué es:** la Biblia contada **de Génesis a Apocalipsis**, en temporadas y capítulos de **unos 30 minutos o más**, con la estructura del guion modelo del creador («La estrella de Belén»):
  - una pregunta-misterio al inicio, que se responde al final;
  - partes con título;
  - una línea «Imagen:» por escena;
  - citas cortas de la Reina-Valera 1960;
  - contexto histórico y arqueológico (fuentes externas verificadas);
  - Jaser y Enoc avisando que no son Biblia;
  - un mensaje para la vida;
  - el cierre «Esto es El Poder de la Fe»;
  - el avance del capítulo siguiente.
- Cada capítulo deja **una pregunta abierta que se conecta con el siguiente**, para que quien no vio el anterior quiera verlo.
- **Separados de la serie, no mezclar:** «Grandes historias jamás contadas», «Lo que no te contaron», los versículos para cada momento y las oraciones humanizadas. Son proyectos aparte, cada uno por su lado.
- **Las 22 temporadas (unos 237 capítulos):**
  1. El principio (15)
  2. Abraham (12)
  3. Isaac y Jacob (10)
  4. José (12)
  5. Moisés y el Éxodo (14)
  6. El desierto (10)
  7. La tierra prometida (8)
  8. Los jueces (12)
  9. Samuel y Saúl (10)
  10. David (12)
  11. Salomón y el reino dividido (10)
  12. Los profetas de fuego (10)
  13. La caída (12)
  14. El exilio (12)
  15. El regreso (8)
  16. Los 400 años de silencio (6)
  17. El nacimiento (8)
  18. El ministerio de Jesús (16)
  19. La pasión y la resurrección (10)
  20. La iglesia (8)
  21. Pablo (12)
  22. El Apocalipsis (10)
- **Cómo se hace un capítulo:**
  1. Escribe el guion en `fe/guiones/tXcYY.txt`, con el mismo formato que `t1c01.txt`: `@claves` de datos, `## tiempo | título` por parte, `@img:` y `@tono:` por escena, y luego los párrafos narrados con números y citas escritos como se leen.
  2. Ejecuta `python3 herramientas/fe_build.py tXcYY`. Genera `fe/tXcYY.json` (para el en vivo) y en `fe/descargas/` el guion en Word, la narración para voz en Word y la narración en .txt. Los tiempos de cada parte se calculan solos, a 145 palabras por minuto.
  3. Ábrelo en `fe?cap=tXcYY`. Las imágenes del creador van en `fe/img/tXcYY/NN.jpg` (16:9). Si falta una, el en vivo usa un fondo de color según el tono.
  4. Envía los archivos al creador y **espera su aprobación antes del capítulo siguiente**.
- **Estado:** el capítulo 1, «Antes de todo» (Génesis 1:1–2:3), está hecho y **en revisión**: el botón «✝️ La Fe» y la página solo los ve el creador.
  El capítulo 2, «El jardín» (Génesis 2:4–3:24), fue aprobado. El capítulo 3, «Al este del Edén» (Génesis 4), está hecho y en revisión.
  Sigue el capítulo 4, «El hombre que no murió» (Génesis 5, Enoc), cuando el creador lo apruebe.
  Al agregar un capítulo, súmalo a `CAPS` en `fe.js` (selector de capítulos).
- **Fuentes del creador:** `material/` (no se publica) tiene, entre otros, la Biblia Reina-Valera, la Biblia de Jerusalén, Salmos, Jaser, Enoc y los evangelios apócrifos.
  Los apócrifos y los libros esotéricos van solo de madrugada (1 a 3 am).

## 7b. Épocas del canal (Navidad / todo el año)
- `programacion.js` decide la época por fecha: **Navidad del 15-11 al 25-12**, el resto del año **CUBAS TV** sin Santa (`PARRILLA_ANUAL`, temporadas especiales con `id`; Reyes Magos del 26-12 al 06-01).
- Se puede forzar desde /admin (Programación → Época) o con `?epoca=anual|navidad`.
- En «todo el año», `yt-live.js` (`ANUAL`) quita Santa, la Lista de los buenos, el portal, los cuentos y quiz navideños, cambia la marca a CUBAS TV y usa `temporadas-data.js` (música, fondos y portadas sin Navidad).
- La lista de temporadas y dónde subir su contenido está en `TEMPORADAS.md` (carpetas `assets/temporadas/<id>/`).

## 8. Pendientes conocidos
- El creador debe activar la verificación en dos pasos en Cloudflare, Supabase, GitHub y Twilio. Gmail ya la tiene.
- Hay ideas ofrecidas que el creador todavía no aceptó:
  - guardar la lista de reproducción de la consola en cada laptop;
  - un dominio propio (por ejemplo cubastv.com) para que TikTok abra mejor los enlaces.
