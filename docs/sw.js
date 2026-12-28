// Netz zuerst, sonst Cache: online immer aktuell, offline trotzdem nutzbar.
const CACHE = 'bagel-v1';
const FILES = ['./', 'style.css', 'app.js', 'manifest.webmanifest', ...['szene', 'unterseite', 'oberseite', 'cream-cheese', 'chicken', 'rucola', 'senfsauce'].map(n => `img/${n}.webp`), 'img/icon-192.png', 'img/icon-512.png', 'img/icon-180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('bagel-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
