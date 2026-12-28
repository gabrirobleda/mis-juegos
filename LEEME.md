# Mis juegos

Sopas de letras en español y francés, y dibujos para colorear tocando. Pensada para personas mayores y tablets antiguas: todo grande y con toques tolerantes. Funciona sin internet.

- `docs/` es la app entera, sin dependencias ni compilación. Código compatible con navegadores antiguos (nada de `?.`, `gap` en flex, `aspect-ratio`…).
- Palabras: `docs/palabras.js` (4–7 letras, sin tildes). Dibujos: `docs/dibujos.js`.

## Publicar un cambio

    node herramientas/prueba.mjs
    node herramientas/version.mjs

y subirlo. `version.mjs` es imprescindible: sin versión nueva la tablet no se entera. La tablet descarga el cambio al abrir la app con internet y lo aplica en la pantalla de inicio, sin borrar lo que haya hecho.
