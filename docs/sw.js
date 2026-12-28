/* Guarda la app entera en la tablet para que funcione sin internet.
   VERSION y FOTOS las escribe herramientas/version.mjs: al cambiar, la tablet se actualiza sola. */
const VERSION = 'juegos-7314ef15c7';
const FOTOS = ['fotos/gatitos.webp', 'fotos/paris.webp', 'fotos/patio.webp', 'fotos/girasoles.webp', 'fotos/gallina.webp', 'fotos/desayuno.webp', 'fotos/puerto.webp', 'fotos/perrito.webp', 'fotos/ramo.webp', 'fotos/otono.webp', 'fotos/lavanda.webp', 'fotos/loros.webp', 'fotos/caballos.webp', 'fotos/molinos.webp', 'fotos/tren.webp', 'fotos/mariposa.webp', 'fotos/navidad.webp', 'fotos/cisnes.webp', 'fotos/costura.webp', 'fotos/petirrojo.webp', 'fotos/montana.webp', 'fotos/zorro.webp', 'fotos/globos.webp', 'fotos/playa.webp'];
const ARCHIVOS = ['./', 'estilo.css', 'palabras.js', 'sopa.js', 'dibujos.js', 'fotos.js', 'app.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];

self.addEventListener('install', (e) => {
  // 'reload' evita que se cuele una copia vieja de la caché normal del navegador.
  // Las fotos pesan y no cambian: si ya están en la versión anterior se copian, sin volver a descargarlas.
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' })))
      .then(() => FOTOS.reduce((antes, f) => antes.then(() => caches.match(f))
        .then((r) => (r ? c.put(f, r) : c.add(f))), Promise.resolve())))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.indexOf('juegos-') === 0 && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then((c) =>
    (e.request.mode === 'navigate' ? c.match('./') : c.match(e.request, { ignoreSearch: true }))
      .then((r) => r || fetch(e.request))));
});
