const CACHE = 'brasa-local-v3';
const OLD_CACHES = ['brasa-local-v1', 'brasa-local-v2'];
const FILES = ['./', './index.html', './manifest.webmanifest', './assets/icon.svg', './assets/icon-192.png', './assets/icon-512.png'];
const shellUrl = new URL('./index.html', self.registration.scope).href;
const startUrl = new URL('./', self.registration.scope).href;
const assets = new Set(FILES.slice(2).map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  const requests = FILES.map(path => new Request(new URL(path, self.registration.scope), {cache: 'reload'}));
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(requests)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(Promise.all(OLD_CACHES.map(name => caches.delete(name))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const page = url.origin + url.pathname;
  const navigation = request.mode === 'navigate' && (page === startUrl || page === shellUrl);
  if (!navigation && !assets.has(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = navigation ? shellUrl : request;
    try {
      const response = await fetch(request, {cache: 'no-cache'});
      if (!response.ok) return (await cache.match(key)) || response;
      await cache.put(key, response.clone()).catch(() => {});
      return response;
    } catch {
      return (await cache.match(key)) || Response.error();
    }
  })());
});
