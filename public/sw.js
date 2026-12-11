const CACHE_VERSION = 'mimiko-shell-v1';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const PAGE_CACHE = `${CACHE_VERSION}-pages`;
const OFFLINE_URL = new URL('./offline.html', self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PAGE_CACHE)
      .then((cache) => cache.add(OFFLINE_URL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('mimiko-') && key !== STATIC_CACHE && key !== PAGE_CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const isSupabaseApi = /\/(auth|rest|functions)\/v1\//.test(url.pathname);
  if (isSupabaseApi) {
    event.respondWith(fetch(request).catch(() => new Response(
      JSON.stringify({ error: 'You are offline. Please reconnect and try again.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    )));
    return;
  }

  const isPublicProductImage = /\/storage\/v1\/object\/public\/(product-images|website-content)\//.test(url.pathname);
  const isStaticResource = request.destination === 'style'
    || request.destination === 'script'
    || request.destination === 'font'
    || request.destination === 'image'
    || isPublicProductImage;

  if (isStaticResource) {
    event.respondWith(caches.open(STATIC_CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      const network = fetch(request).then((response) => {
        if (response.ok && (response.type === 'basic' || response.type === 'cors')) {
          void cache.put(request, response.clone());
        }
        return response;
      });
      return cached || network;
    }));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request)
      .then((response) => {
        if (response.ok && url.origin === self.location.origin) {
          const copy = response.clone();
          void caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => (await caches.match(request)) || (await caches.match(OFFLINE_URL))));
  }
});
