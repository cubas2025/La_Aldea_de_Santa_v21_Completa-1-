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
| `fuentes/` | Playfair Display y Montserrat (OFL), incluidas |
| `lib/globe.gl.min.js` | Librería del globo 3D (incluida, no depende de internet) |
| `videos/lista.json` | Lista de videos para los viajes largos |

## Integración en La aldea mágica

Ya está integrada: botón **🎁 Entrega de regalos** en la cabecera, que abre la página `#entrega-regalos` dentro de la app (código en `entrega-regalos.js`). El globo solo se carga al entrar en esa página y se descarga al salir.

Todo es local: mapas, fuentes (`fuentes/`, licencia OFL), banderas, contornos y la librería del globo están en esta carpeta. No depende de ningún servicio externo.

Para OBS: fuente «Navegador» a 1920×1080 con la dirección `https://tu-sitio/entrega-de-regalos/` (en el Panel del creador hay un botón para copiarla).

## Videos de los viajes largos

Copia tus videos MP4 en la carpeta `videos/` y escribe sus nombres en `videos/lista.json`:

```json
["santa-vuela-1.mp4", "santa-vuela-2.mp4"]
```

## Clima

La tarjeta del clima solo aparece cuando el globo se abre dentro de Claude (conector Vaisala Xweather). En la app no se muestra, para no depender de servicios externos; el resto funciona igual.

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
