#!/bin/sh
# Traduce el canal completo (en-vivo-youtube.html y sus archivos) para los TV box con navegadores antiguos (Chrome 64 o más nuevo):
# crea en-vivo-tele.html y tele/canal/. NO edites esos archivos: cambia los originales y vuelve a ejecutar esto desde la raíz.
# Necesita Node y esbuild (npm i esbuild, y ESBUILD=ruta/al/ejecutable si no está instalado de forma global).
set -e
ESBUILD="${ESBUILD:-esbuild}" python3 herramientas/tele_canal.py
