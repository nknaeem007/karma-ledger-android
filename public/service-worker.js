// This is a basic service worker for caching assets.
const CACHE_NAME = 'karma-ledger-cache-v1';
const urlsToCache = [
  '/',
  '/employees',
  '/analyze',
  '/send-sms',
  '/payment-slip',
  '/gallery',
  '/bulk-advance',
  '/settings',
  '/offline',
  '/manifest.json',
  '/icon-192x192.png',
  '/icon-512x512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        // Add all core assets to cache
        return cache.addAll(urlsToCache);
      })
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Cache hit - return response
        if (response) {
          return response;
        }

        // Clone the request to use it in the cache and for the network request
        const fetchRequest = event.request.clone();

        return fetch(fetchRequest).then(
          (response) => {
            // Check if we received a valid response
            if (!response || response.status !== 200 || response.type !== 'basic') {
              // For non-navigational requests, just return the response
              if(event.request.mode !== 'navigate') {
                return response;
              }
              // For navigational requests, fall back to the offline page
              return caches.match('/offline');
            }

            // Clone the response to put it in the cache
            const responseToCache = response.clone();

            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache);
              });

            return response;
          }
        ).catch(() => {
            // If network request fails, and it's a navigation request, show offline page
            if(event.request.mode === 'navigate') {
                return caches.match('/offline');
            }
        });
      })
  );
});

self.addEventListener('activate', (event) => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});
