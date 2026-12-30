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

## Fotos de la familia (`almacen/`)

Los nietos envían fotos desde una página web y la tablet las baja sola cuando hay internet (al abrir la app, al volver al inicio y cada 2 minutos). Quedan guardadas y se ven también sin conexión.

- La página para enviar es https://fotos.para-mamie.workers.dev (sin el código no deja entrar). Sale en francés si el móvil está en francés; se cambia con el botón de arriba o abriéndola con `?fr` o `?es` (`https://fotos.para-mamie.workers.dev/?fr#CÓDIGO`).
- `almacen/` es un Worker de Cloudflare con un almacén KV (plan gratuito: 1 GB). Sirve la página para enviar y guarda las fotos **cifradas**.
- Vídeos: hasta un minuto y de uno en uno. La página los regraba en pequeño (854 px, unos 10 MB por minuto) mientras se reproducen, en WebM si el móvil sabe y si no en MP4. En el almacén duran 60 días; la tablet guarda los 40 últimos y de los demás deja la portada. En Android 8.1 simulado se ve el WebM; el MP4 solo se oye, igual que cualquier MP4 en ese emulador, así que falta verlo en la tablet real.
- Todo depende del **código de la familia** (`docs/cifrado.js`). Está en `almacen/privado/`, que no se sube a GitHub: guardar copia. Si se pierde o se cambia, las fotos enviadas no se pueden recuperar.
- La página enseña las 12 últimas y «Ver más» saca otras 12 cada vez, para no bajarlas todas al abrirla. En el almacén no se borra ninguna foto sola.
- La página se abre con el código detrás de `#`, que el navegador no envía al servidor.
- En la tablet se pone una vez: en el inicio, mantener pulsada la esquina de «versión N» dos segundos (vale toda la esquina mientras no haya código). Sin código no aparece el botón «Fotos».

Publicar un cambio del almacén (desde `almacen/`): `npx wrangler@4 deploy`. Probar en local: `node codigo.mjs` y `npx wrangler@4 dev --local --port 8787`, con el código de prueba que está en `codigo.mjs`.

## Corazones, «vista» y pantalla «Para la familia» (versión 12)

- Al ver una foto o tocar «Me gusta», la tablet lo apunta y lo manda en cuanto hay internet (`POST /api/estado/<id>`). La página de la familia enseña «Sin ver todavía», «✓ Vista» o «❤️ Le gusta».
- La esquina de «versión» abre «Para la familia»: poner o cambiar el código, y dejar internet solo para esta app. Dos segundos si no hay código; cuatro si ya está puesto.
- El corte de internet es de la app de Android 1.1 o posterior (`Bloqueo.java`): una VPN local que no lleva a ningún sitio y de la que solo se libra esta app. Se vuelve a poner al encender (`AlEncender.java`). Con ella puesta no se actualizan las demás apps, y para un wifi con página de entrada hay que quitarla un momento.

## Dominó: cómo se coloca

Las dobles van siempre cruzadas a sus dos vecinas, también en las esquinas (lo comprueba `prueba.mjs`). Cada ficha viaja 1,9 s desde la mano o el montón, suena al llegar y parpadea. La máquina espera 2,2 s: Mamie necesita ver qué ha pasado.

## Pantalla de la foto (versión 14)

Anterior (azul) y siguiente (verde) son dos franjas altas a los lados de la foto; arriba solo «Todas» y un corazón grande, sin texto.

Turnos (versión 15): el lado que juega está iluminado y el otro se oscurece; cambia cuando la ficha ha llegado, no antes.

En la mano de Mamie, las fichas que no puede poner llevan una X roja; las que sí, no se señalan (versión 16).

## Botones de control (versión 17)

Siempre arriba y grandes (`barra()` en `app.js`): abajo Mamie les da sin querer con la mano. En vertical, una barra a todo lo ancho; con la tablet tumbada, arriba a la derecha. No volver a poner ninguno abajo.

El corazón, una vez puesto, no se puede quitar (versión 18).

## Botones táctiles de la tablet (app 1.2) y pasar fotos (versión 19)

- «Atrás» no hace nada y «recientes» devuelve a la app al momento (`Principal.java`): Mamie los toca al sujetar la tablet. El de inicio, que es de apretar, sí sale de la app: es la salida para la familia.
- En las fotos no va nada a los lados, que es por donde la agarra: «Anterior» y «Siguiente» están arriba, y también se pasa deslizando.

## Sentido de la app (app 1.6, versión 23)

De la 1.3 a la 1.5 fue siempre al revés, para que los botones de la tablet quedaran arriba. Con los bloqueos ya no hacía falta y volvió a su sentido normal. Desde la 1.7 va fija de pie: no gira al tumbar la tablet. Al probar, abrir con `am start`: `monkey` cambia el giro automático.

## Actualizar la app desde el menú oculto (app 1.4, versión 20)

Esquina de abajo a la derecha, cuatro segundos → «Actualizar la app» (solo sale si hay una más nueva). `Actualizar.java` baja la última de GitHub y Android pide confirmarlo; funciona con «Solo esta app» puesto. Al publicar una app: subir `versionCode`/`versionName` en el manifiesto y `VERSION_APP` en `docs/app.js`, compilar, crear la versión en GitHub con el archivo `mis-juegos.apk` y publicar la web.

Versión 21: la letra de la ayuda en la sopa va en blanco, más grande, sobre un círculo rojo que no se apaga (antes era un aro fino que parpadeaba y Mamie no lo veía).

## Barra de notificaciones (app 1.5, versión 22)

La abre sin querer. Android no deja quitarla: `cerrarBarra` (`Principal.java`) la cierra en cuanto se abre encima de los juegos. Fuera de la app funciona como siempre.
