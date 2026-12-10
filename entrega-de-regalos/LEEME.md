# Entrega de regalos · La aldea mágica

Globo 3D donde Santa recorre 11.683 lugares de 195 países, cada uno a su medianoche real del 25 de diciembre de 2026.

## Contenido

| Archivo | Qué es |
|---|---|
| `index.html` | La aplicación completa (estilos y código dentro) |
| `ruta.json` | Ruta de Santa: lugares, coordenadas, hora de llegada, países y población |
| `paises.json` | Contornos de los países (para encuadrar cada país) |
| `contornos/` | Contorno detallado de cada país (escala 1:10 millones), en 8 grupos |
| `noche/` y `noche.json` | Imagen nocturna real de la NASA recortada para cada país (Black Marble 2016) |
| `luces.json` | Luces de unas 200.000 ciudades y pueblos, según su población |
| `banderas/` | 195 banderas en SVG |
| `tierra-noche.jpg` | Globo de noche en 8K a partir de NASA Black Marble 2016 |
| `tierra-dia.jpg` | Globo de día (NASA Blue Marble) |
| `cielo.jpg` | Fondo de estrellas |
| `lib/globe.gl.min.js` | Librería del globo 3D (incluida, no depende de internet) |
| `videos/lista.json` | Lista de videos para los viajes largos |

## Cómo integrarla en tu app

1. Copia la carpeta `entrega-de-regalos` completa dentro de tu repositorio, por ejemplo en `public/entrega-de-regalos/`.
2. Ábrela desde tu servidor web: `https://tu-sitio/entrega-de-regalos/`. No funciona abriendo el archivo con doble clic, porque necesita cargar `ruta.json` por la web.
3. Para mostrarla dentro de otra página de tu app:
   ```html
   <iframe src="/entrega-de-regalos/" style="width:100%;height:100vh;border:0" allow="fullscreen"></iframe>
   ```
4. Para OBS: agrega una fuente de navegador con la dirección de la página, a 1920×1080.

## Videos de los viajes largos

Copia tus videos MP4 en la carpeta `videos/` y escribe sus nombres en `videos/lista.json`:

```json
["santa-vuela-1.mp4", "santa-vuela-2.mp4"]
```

## Clima en tiempo real

Dentro de Claude, el clima viene del conector Vaisala Xweather. **Fuera de Claude ese conector no existe**, así que en tu app la tarjeta del clima no aparece (el resto funciona igual). Para tener clima en tu app hay que conectarla a un servicio del clima con tu propia clave (por ejemplo Open-Meteo, que es gratuito); la función que lo pide está en `index.html`, en el bloque «clima en tiempo real».

## Mapas en alta resolución

En **Controles → Mapa** hay dos opciones de alta resolución que se cargan desde internet a medida que la cámara se acerca:

- **Noche real NASA**: luces nocturnas reales de NASA Black Marble (dominio público). Es la opción por defecto.
- **Satélite detallado**: imagen satelital de Esri World Imagery, con detalle hasta nivel de calles. Requiere mostrar la atribución (ya aparece en pantalla) y revisar los términos de uso de Esri si el canal es comercial.

Si el navegador no puede cargarlas (sin internet, o dentro de Claude), la app usa los mapas incluidos en la carpeta.

## Teclas

- `H`: oculta todos los rótulos para transmitir.
- Espacio: pausa el modo Ensayo.

## Créditos de los datos

- Lugares y coordenadas: GeoNames (CC BY 4.0) y countries-states-cities-database (ODbL).
- Fronteras: Natural Earth vía world-atlas (dominio público).
- Mapas del globo: NASA Blue Marble y Black Marble (dominio público), vía three-globe.
- Banderas: flag-icons (MIT).
- Globo 3D: globe.gl (MIT).
- Población por país: GeoNames, ajustada a 8.200 millones de personas (aproximada).
