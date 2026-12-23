// Renos perdidos v2.0.4: funcionamiento sin conexión.
// Al publicar una versión nueva del juego, sube el número de CACHE
// (p. ej. renos-perdidos-v2.1) para que los móviles descarguen la nueva.
const CACHE = 'renos-perdidos-v2.0.4';
const FILES = ['./', 'index.html', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'icons/icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE)
      .map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // La página: primero red (así llegan las actualizaciones) y, si no hay
  // conexión, la copia guardada.
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request)
      .then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put('index.html', copy));
        return r;
      })
      .catch(() => caches.match('index.html', { ignoreSearch: true })));
    return;
  }
  // Iconos y manifest: copia guardada primero, refresco en segundo plano.
  e.respondWith(caches.match(e.request, { ignoreSearch: true })
    .then(hit => {
      const net = fetch(e.request).then(r => {
        if (r.ok) {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return r;
      }).catch(() => hit);
      return hit || net;
    }));
});
