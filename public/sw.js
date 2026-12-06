const CACHE_NAME = 'aurora-drift-v3';
const CORE_ASSETS = [
  './manifest.json',
  './favicon.ico',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

function isNativeOrigin() {
  const host = self.location.hostname;
  return (
    host === 'tauri.localhost' ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    self.location.protocol === 'tauri:'
  );
}

self.addEventListener('install', (event) => {
  if (!isNativeOrigin()) {
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {}),
    );
  }
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  if (isNativeOrigin()) {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
        .then(() => self.registration.unregister())
        .then(() => self.clients.matchAll({ type: 'window' }))
        .then((windowClients) =>
          Promise.all(
            windowClients.map((client) =>
              'navigate' in client ? client.navigate(client.url).catch(() => {}) : Promise.resolve(),
            ),
          ),
        )
        .catch(() => {}),
    );
    return;
  }

  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (isNativeOrigin()) return;
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isNavigation =
    event.request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html');

  if (isNavigation) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html'))),
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return response;
      });
    }),
  );
});
