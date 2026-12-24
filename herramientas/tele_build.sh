#!/bin/sh
# Rehace las copias que usa la versión para TV box (tele.html), en código que entienden los navegadores antiguos (Chrome 51+).
# Ejecútalo desde la raíz cada vez que cambies programacion.js o regalos-musica.js, y sube la versión ?v= en tele.html.
set -e
for f in programacion regalos-musica; do npx --yes esbuild@0.25.0 "$f.js" --target=es2015 --charset=utf8 --outfile="tele/$f.js"; done
