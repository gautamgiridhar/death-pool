// Offline engine: uses the latest version when online, the saved copy when offline.
const CACHE = 'poker-banks-v3';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const fromCache = () => caches.match(e.request, { ignoreSearch: true });
  const fromNet = fetch(e.request, { cache: 'no-cache' }).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  });
  // Network first (3 s), saved copy if offline or slow.
  const timeout = new Promise(resolve => setTimeout(resolve, 3000));
  e.respondWith(
    Promise.race([fromNet.catch(() => null), timeout]).then(res => res || fromCache().then(hit => hit || fromNet))
  );
});
