const CACHE_NAME = 'mukunda-static-016593a1e90d';
const HTML_CACHE = 'mukunda-pages-016593a1e90d';
const PRECACHE_URLS = [
  './site.059f6782920c.min.css',
  './site.adb823577cf7.min.js',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  const keep = new Set([CACHE_NAME, HTML_CACHE]);
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => /^mukunda-(static|pages)-/.test(k) && !keep.has(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isHtmlRequest(request, url) {
  return request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html');
}

function isStaticAsset(url) {
  return /\.(css|js|webp|jpe?g|png|svg|ico|woff2?)$/i.test(url.pathname);
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js') || url.pathname === '/sw.js') return;

  if (isHtmlRequest(request, url)) {
    event.respondWith(
      fetch(request)
        .then(res => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(HTML_CACHE).then(cache => cache.put(request, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(request)) || Response.error())
    );
    return;
  }

  if (isStaticAsset(url)) {
    const versioned = /\.[a-f0-9]{12}\.min\.(css|js)$/.test(url.pathname) || url.searchParams.has('v');
    if (versioned) {
      event.respondWith(
        caches.match(request).then(cached => cached || fetch(request).then(res => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return res;
        }))
      );
      return;
    }

    // Stale-while-revalidate for unversioned images/media
    event.respondWith(
      caches.open(CACHE_NAME).then(cache =>
        cache.match(request).then(cached => {
          const networkFetch = fetch(request).then(res => {
            if (res && res.status === 200 && res.type === 'basic') {
              cache.put(request, res.clone());
            }
            return res;
          });
          if (!cached) return networkFetch;
          event.waitUntil(networkFetch.catch(() => {}));
          return cached;
        })
      )
    );
  }
});
