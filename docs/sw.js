/* Guarda la app entera en la tablet para que funcione sin internet.
   VERSION la escribe herramientas/version.mjs: al cambiar, la tablet se actualiza sola. */
const VERSION = 'juegos-f78c1b8fd4';
const ARCHIVOS = ['./', 'estilo.css', 'palabras.js', 'sopa.js', 'dibujos.js', 'app.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];

self.addEventListener('install', (e) => {
  // 'reload' evita que se cuele una copia vieja de la caché normal del navegador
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
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then((c) =>
    (e.request.mode === 'navigate' ? c.match('./') : c.match(e.request, { ignoreSearch: true }))
      .then((r) => r || fetch(e.request))));
});
