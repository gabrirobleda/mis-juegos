# Mis juegos

Sopas de letras en español y francés (se desliza el dedo sobre la palabra), dibujos para colorear tocando y dominó contra la máquina. Pensada para personas mayores y tablets antiguas: todo grande y con toques tolerantes. Funciona sin internet.

- `docs/` es la app entera, sin dependencias ni compilación. Código compatible con navegadores antiguos (nada de `?.`, `gap` en flex, `aspect-ratio`…).
- Palabras: `docs/palabras.js` (4–7 letras, sin tildes). Dibujos: `docs/dibujos.js`. Reglas del dominó: `docs/domino.js`.

## Por qué no hay manifiesto

El 28/12/2026 la app instalada se cerraba al abrir («s'est arrêté») en la Tab A. Con manifiesto, Chrome instala un WebAPK que Google genera en formato dex 039, y Android 8 o anterior no puede leerlo. No depende de la web. Sin manifiesto, y con `mobile-web-app-capable`, «Añadir a pantalla de inicio» crea un acceso directo que abre en su propia ventana y no usa ese APK. No volver a poner manifiesto, ni mover la app a la raíz de un dominio (ahí Chrome crearía un WebAPK aunque no lo haya).

## Publicar un cambio

    node herramientas/prueba.mjs
    node herramientas/version.mjs

y subirlo. `version.mjs` es imprescindible: sin versión nueva la tablet no se entera. La tablet descarga el cambio al abrir la app con internet y lo aplica en la pantalla de inicio, sin borrar lo que haya hecho.

## Lo que se quitó

Los puzles, sus 24 fotos y las herramientas para generarlas se quitaron en la versión 5 porque no se le daban bien. Están en la versión 4 del historial de git (etiqueta `v1.0`).

## La app de Android (`android/`)

Es una ventana a pantalla completa que muestra la web: sin barra, sin WebAPK, y con los juegos actualizándose solos como siempre. Solo hay que volver a compilarla si cambia algo de `android/` (subir `versionCode`):

    bash android/compilar.sh

Usa el SDK de `D:\Android\sdk`. La firma está en `android/firma/`, que no se sube a GitHub: guardar copia, porque sin ella habría que desinstalar la app para poner una nueva. El instalador se publica en *Releases*:
https://github.com/gabrirobleda/mis-juegos/releases/latest/download/mis-juegos.apk
