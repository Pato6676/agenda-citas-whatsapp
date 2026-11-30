/* AgendaPro Local — Service Worker (offline-first para archivos estáticos).
   Sube CACHE_VERSION cada vez que publiques cambios para que los celulares se actualicen. */
const CACHE_VERSION = 'agendapro-v1';
const ASSETS = [
  './', 'index.html', 'config-negocio.js', 'manifest.json',
  'css/styles.css',
  'js/util.js', 'js/store.js', 'js/agenda.js', 'js/mensajes.js', 'js/booking.js', 'js/admin.js', 'js/app.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Red primero para que los cambios de config se vean al instante; caché si no hay conexión.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE_VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
