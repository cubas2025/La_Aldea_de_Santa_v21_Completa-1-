#!/bin/sh
# Compila la app de la tele y deja tele.apk en la raíz (se publica en /tele.apk). Se ejecuta desde la raíz del proyecto.
# Antes: apt-get install -y --no-install-recommends aapt apksigner zipalign dalvik-exchange libandroid-23-java
# LLAVE = archivo de la llave (lo guarda el creador; NUNCA se sube aquí). CLAVE_ARCHIVO = archivo con su contraseña.
# Para una versión nueva: sube versionCode en AndroidManifest.xml y usa SIEMPRE la misma llave; con otra, hay que desinstalar la app anterior.
set -e
: "${LLAVE:?falta LLAVE}" "${CLAVE_ARCHIVO:?falta CLAVE_ARCHIVO}"
A=/usr/lib/android-sdk/platforms/android-23/android.jar; D=android-tv; T=$(mktemp -d)
aapt2 compile --dir $D/res -o $T/res.zip
aapt2 link -I $A --manifest $D/AndroidManifest.xml -o $T/a.apk $T/res.zip
mkdir $T/c; javac -encoding UTF-8 -source 8 -target 8 -bootclasspath $A -d $T/c $(find $D/src -name '*.java')
dalvik-exchange --dex --min-sdk-version=21 --output=$T/classes.dex $T/c
(cd $T && zip -q a.apk classes.dex)
zipalign -f 4 $T/a.apk $T/b.apk
apksigner sign --ks "$LLAVE" --ks-pass file:"$CLAVE_ARCHIVO" --min-sdk-version 21 --out tele.apk $T/b.apk
rm -rf $T tele.apk.idsig
