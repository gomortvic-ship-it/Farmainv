// Primero busca la versión nueva en internet; si no hay conexión, usa la guardada.
const CACHE = 'farmainv-v100';
const EXTERNOS = ['cdnjs.cloudflare.com', 'unpkg.com', 'www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

const SHELL = ['./', 'index.html', 'data.json', 'config.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];

// Guarda cada archivo por separado: si uno falta, los demás sí se guardan.
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE)
    .then(c => Promise.allSettled(SHELL.map(f => c.add(new Request(f, { cache: 'reload' })))))
    .then(() => self.skipWaiting())
));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  const propio = url.origin === self.location.origin;
  if (req.method !== 'GET' || !(propio || EXTERNOS.includes(url.hostname))) return;
  e.respondWith(
    fetch(req, propio ? { cache: 'no-store' } : undefined)
      .then(res => {
        if (res.ok || res.type === 'opaque') {
          const copia = res.clone();
          e.waitUntil(caches.open(CACHE).then(c => c.put(req, copia)));
        }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || Response.error()))
  );
});
