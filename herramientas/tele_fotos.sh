#!/bin/sh
# Saca las fotos que usa la versión para TV box (tele/fotos/) de los mismos videos del canal. Se ejecuta desde la raíz.
# Si agregas videos a live-data.js (nochebuena) o temporadas-data.js, vuelve a ejecutarlo.
set -e
O=tele/fotos; mkdir -p $O
una(){ d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"); s=$(echo "$d*0.45"|bc -l); ffmpeg -v error -nostdin -y -ss $s -i "$1" -frames:v 1 -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720" -q:v 5 "$O/$2.jpg"; }
{ for n in 02 03 04 05 06 07 08 09 10 11 12 13 15 29; do echo assets/en-vivo/laponia/laponia-$n-h.mp4; done
  ls entrega-de-regalos/paisajes/*.mp4; echo entrega-de-regalos/trineo/pista-h.mp4
  node -e "global.window={};require('./live-data.js');require('./temporadas-data.js');for(const v of [...window.ALDEA_LIVE.nochebuena.videos,...window.CUBASTV_ANUAL.videos])console.log(v.src)"; } | while read f; do una "$f" "$(basename "$f" .mp4 | sed 's/-h$//')"; done
# Películas de la salida y la llegada: una foto cada 4 segundos
for p in salida llegada; do ffmpeg -v error -nostdin -y -i entrega-de-regalos/trineo/$p-h.mp4 -vf "fps=1/4,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720" -q:v 5 -start_number 0 "$O/$p-%02d.jpg"; done
