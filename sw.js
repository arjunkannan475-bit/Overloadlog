/* OverloadLog service worker — app shell cached for offline use.
   Network-first so a local edit is never hidden behind a stale cache. */
const VERSION = 'overloadlog-v3';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './theme.js',
  './manifest.webmanifest',
  './icons/favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  const cachePut = res => {
    if (res && res.ok) caches.open(VERSION).then(c => c.put(req, res.clone()));
    return res;
  };

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(cachePut)
        .catch(() => caches.match(req)
          .then(hit => hit || caches.match('./index.html'))
          .then(hit => hit || Response.error()))
    );
    return;
  }

  event.respondWith(
    fetch(req).then(cachePut)
      .catch(() => caches.match(req).then(hit => hit || Response.error()))
  );
});

self.addEventListener('message', event => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});
