const CACHE_NAME = 'kritagya-portfolio-v3';
const ASSETS_TO_CACHE = [
  '/portfolio-website-react/',
  '/portfolio-website-react/index.html',
];

// Install Event - Pre-cache core shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

// Activate Event - Clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event - Bypass cache for stats/cross-origin, Network-First for HTML, Stale-While-Revalidate for assets
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const requestUrl = event.request.url;

  // Never intercept visitor-stats.json or cross-origin requests (e.g. raw.githubusercontent.com)
  // so browser cache: 'no-store' and cache-busting query params hit the live origin directly
  if (
    requestUrl.includes('visitor-stats.json') ||
    !requestUrl.startsWith(self.location.origin)
  ) {
    return;
  }

  // Use Network-First for HTML navigation so users always receive the latest deployed bundle references
  const isHtmlRequest =
    event.request.mode === 'navigate' ||
    requestUrl.endsWith('/portfolio-website-react/') ||
    requestUrl.endsWith('/index.html');

  if (isHtmlRequest) {
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' })
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // If network fails (offline / low bandwidth timeout), return cached asset
          return cachedResponse;
        });

      return cachedResponse || fetchPromise;
    })
  );
});
