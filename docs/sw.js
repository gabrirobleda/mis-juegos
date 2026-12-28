/* Guarda la app entera en la tablet para que funcione sin internet.
   VERSION la escribe herramientas/version.mjs: al cambiar, la tablet se actualiza sola. */
const VERSION = 'juegos-037a5dbb31';
const ARCHIVOS = ['./', 'estilo.css', 'palabras.js', 'sopa.js', 'dibujos.js', 'domino.js', 'cifrado.js', 'fotos.js', 'app.js',
  'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  // 'reload' evita que se cuele una copia vieja de la caché normal del navegador.
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.indexOf('juegos-') === 0 && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.url.indexOf(self.location.origin) !== 0) return; // el almacén de fotos va aparte
  e.respondWith(caches.open(VERSION).then((c) =>
    (e.request.mode === 'navigate' ? c.match('./') : c.match(e.request, { ignoreSearch: true }))
      .then((r) => r || fetch(e.request))));
});
