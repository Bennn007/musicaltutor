const CACHE_PREFIX = 'tutor-studio-shell-';
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const APP_ASSETS = [
  '/',
  '/install.js',
  '/manifest.webmanifest',
  '/icons/tutor.svg',
  '/icons/tutor-180.png',
  '/icons/tutor-192.png',
  '/icons/tutor-512.png'
];
const CDN_SCRIPTS = new Map([
  ['https://cdn.tailwindcss.com/3.4.17', 'no-cors'],
  ['https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js', 'cors']
]);

async function cacheFirst(cache, request) {
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') {
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

async function loadApp(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected) {
      await cache.put('/', response.clone()).catch(() => {});
    }
    return response;
  } catch {
    return (await cache.match('/')) || Response.error();
  }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_ASSETS.map(path => new Request(new URL(path, self.location.origin), { cache: 'reload' })));
    await Promise.allSettled(Array.from(CDN_SCRIPTS, ([url, mode]) => (
      cacheFirst(cache, new Request(url, { mode, credentials: 'same-origin' }))
    )));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  if (sameOrigin && request.mode === 'navigate' && ['/', '/index.html'].includes(url.pathname)) {
    event.respondWith(loadApp(request));
  } else if ((sameOrigin && APP_ASSETS.includes(url.pathname) && url.pathname !== '/') ||
      (request.destination === 'script' && CDN_SCRIPTS.get(url.href) === request.mode)) {
    event.respondWith(caches.open(CACHE_NAME).then(cache => cacheFirst(cache, request)));
  }
});
