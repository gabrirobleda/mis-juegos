#!/bin/bash
# Compila la app sin Gradle:  bash android/compilar.sh   → android/salida/mis-juegos.apk
# La firma está en android/firma/ (fuera de GitHub). Sin ella no se puede actualizar la app ya instalada, solo reinstalarla.
set -e
cd "$(dirname "$0")"
SDK=${ANDROID_SDK:-D:/Android/sdk}; BT=$SDK/build-tools/34.0.0; PLAT=$SDK/platforms/android-34/android.jar
rm -rf salida; mkdir -p salida/clases salida/dex firma
if [ ! -f firma/mis-juegos.jks ]; then
  node -e "process.stdout.write(require('crypto').randomBytes(24).toString('base64url'))" > firma/clave.txt
  keytool -genkeypair -keystore firma/mis-juegos.jks -storepass:file firma/clave.txt -alias juegos -keyalg RSA -keysize 2048 -validity 20000 -dname "CN=Mis juegos"
fi
"$BT/aapt2" compile --dir res -o salida/res.zip
"$BT/aapt2" link --java salida/r -o salida/base.apk -I "$PLAT" --manifest AndroidManifest.xml salida/res.zip
# -parameters evita un fallo de D8 8.2 con clases anónimas compiladas con Java 21
javac -parameters -encoding UTF-8 --release 11 -classpath "$PLAT" -d salida/clases salida/r/io/github/gabrirobleda/misjuegos/R.java src/io/github/gabrirobleda/misjuegos/*.java
java -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 24 --lib "$PLAT" --output salida/dex salida/clases/io/github/gabrirobleda/misjuegos/*.class
(cd salida/dex && jar uf ../base.apk classes.dex)
"$BT/zipalign" -f 4 salida/base.apk salida/alineada.apk
java -jar "$BT/lib/apksigner.jar" sign --ks firma/mis-juegos.jks --ks-pass file:firma/clave.txt --out salida/mis-juegos.apk salida/alineada.apk
java -jar "$BT/lib/apksigner.jar" verify --print-certs salida/mis-juegos.apk | head -2
printf 'formato dex: '; head -c 7 salida/dex/classes.dex | tail -c 3; echo; ls -l salida/mis-juegos.apk
