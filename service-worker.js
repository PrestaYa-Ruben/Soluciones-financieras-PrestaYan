// Service worker de PrestaYan: permite instalar la app y abrirla sin conexión.
// Al subir una versión nueva, cambia el número de CACHE para forzar la actualización.
const CACHE = 'prestayan-v40';
const ARCHIVOS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  // CAMBIO: la versión nueva queda en espera hasta que se toque "Actualizar"
  // en el aviso de la app (la primera instalación se activa sola).
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)));
});

self.addEventListener('message', e => {
  if (e.data && e.data.tipo === 'ACTUALIZAR') self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(claves => Promise.all(claves.filter(k => k.startsWith('prestayan-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Primero la red (siempre la versión más reciente); si no hay conexión, la copia guardada.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // CAMBIO: al abrir la app (navegación) se pide la página sin usar la
  // caché del navegador, para traer siempre la última versión subida.
  const pedido = e.request.mode === 'navigate'
    ? fetch(e.request.url, { cache: 'no-store', credentials: 'same-origin' })
    : fetch(e.request);
  e.respondWith(
    pedido
      .then(resp => {
        if (resp && resp.ok && new URL(e.request.url).origin === location.origin) {
          const copia = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, copia));
        }
        return resp;
      })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
