# Mis juegos

Sopas de letras en español y francés, dibujos para colorear tocando y puzles de 6 o 12 piezas (se tocan dos y se cambian de sitio). Pensada para personas mayores y tablets antiguas: todo grande y con toques tolerantes. Funciona sin internet.

- `docs/` es la app entera, sin dependencias ni compilación. Código compatible con navegadores antiguos (nada de `?.`, `gap` en flex, `aspect-ratio`…).
- Palabras: `docs/palabras.js` (4–7 letras, sin tildes). Dibujos: `docs/dibujos.js`.

## Por qué no hay manifiesto

El 28/12/2026 la app instalada se cerraba al abrir («s'est arrêté») en la Tab A. Con manifiesto, Chrome instala un WebAPK que Google genera en formato dex 039, y Android 8 o anterior no puede leerlo. No depende de la web. Sin manifiesto, y con `mobile-web-app-capable`, «Añadir a pantalla de inicio» crea un acceso directo que abre en su propia ventana y no usa ese APK. No volver a poner manifiesto, ni mover la app a la raíz de un dominio (ahí Chrome crearía un WebAPK aunque no lo haya).

## Publicar un cambio

    node herramientas/prueba.mjs
    node herramientas/version.mjs

y subirlo. `version.mjs` es imprescindible: sin versión nueva la tablet no se entera. La tablet descarga el cambio al abrir la app con internet y lo aplica en la pantalla de inicio, sin borrar lo que haya hecho.

## Fotos de los puzles

Están pintadas con ComfyUI en local (Flux.1 schnell, licencia Apache 2.0). Con ComfyUI abierto:

    node herramientas/fotos.mjs <carpeta> nombre        (los textos están dentro)
    python herramientas/a-webp.py <carpeta> nombre      (reduce, recorta y avisa si hay piezas casi iguales: que pase de 15)

y añadir el nombre en `docs/fotos.js`. Una foto cambiada necesita un nombre nuevo, porque la tablet conserva las que ya tiene.

## La app de Android (`android/`)

Es una ventana a pantalla completa que muestra la web: sin barra, sin WebAPK, y con los juegos actualizándose solos como siempre. Solo hay que volver a compilarla si cambia algo de `android/` (subir `versionCode`):

    bash android/compilar.sh

Usa el SDK de `D:\Android\sdk`. La firma está en `android/firma/`, que no se sube a GitHub: guardar copia, porque sin ella habría que desinstalar la app para poner una nueva. El instalador se publica en *Releases*:
https://github.com/gabrirobleda/mis-juegos/releases/latest/download/mis-juegos.apk
