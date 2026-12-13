const STATIC_CACHE = 'ns-static-v8';
const DYNAMIC_CACHE = 'ns-dynamic-v8';
const IMAGE_CACHE = 'ns-images-v8';

// Critical resources cached on install (shell + LCP images)
const CRITICAL_RESOURCES = [
  '/',
  '/index.html',
  '/logo-sm.png',
  '/home/home-hero-xs.jpg',
  '/home/home-hero-sm.jpg',
  '/placeholder.svg',
];

// Install event - cache critical resources.
// Each resource is added individually: cache.addAll() is all-or-nothing, so a
// single missing file would make the whole service worker installation fail.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => Promise.allSettled(
        CRITICAL_RESOURCES.map((url) => cache.add(url))
      ))
      .then(() => {
        return self.skipWaiting();
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  const KEEP = new Set([STATIC_CACHE, DYNAMIC_CACHE, IMAGE_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter(n => !KEEP.has(n)).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Helper function to check if request is for HTML or JS
function isHTMLOrJS(request) {
  const url = new URL(request.url);
  const pathname = url.pathname;
  return request.mode === 'navigate' || 
         pathname.endsWith('.html') || 
         pathname.endsWith('.js') ||
         pathname.match(/\/js\/.*\.js$/) ||
         pathname.match(/\/css\/.*\.css$/);
}

// Fetch event - Network First for HTML/JS/CSS, Cache First for assets
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip chrome-extension and other non-http requests
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // Skip API requests
  if (url.pathname.startsWith('/api/')) return;

  // Skip external/cross-origin URLs
  if (url.origin !== self.location.origin) return;

  // Cache-First for images (long TTL — hashed filenames ensure freshness)
  if (/\.(png|jpe?g|webp|avif|svg|gif|ico)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(IMAGE_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      })
    );
    return;
  }

  // Network First for HTML, JS, and CSS
  if (isHTMLOrJS(request)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cache successful responses
          if (response && response.status === 200 && response.type === 'basic') {
            const responseToCache = response.clone();
            caches.open(DYNAMIC_CACHE)
              .then((cache) => {
                cache.put(request, responseToCache);
              });
          }
          return response;
        })
        .catch(() => {
          // Fallback to cache if network fails
          return caches.match(request).then((cachedResponse) => {
            if (cachedResponse) {
              return cachedResponse;
            }
            // Fallback to index.html for navigation requests
            if (request.mode === 'navigate') {
              return caches.match('/index.html');
            }
            // event.respondWith() must always resolve to a Response — returning
            // undefined here (e.g. an uncached JS/CSS chunk failing offline, or a
            // blocked cross-origin redirect) throws "Failed to convert value to
            // 'Response'" in the browser console.
            return new Response('', { status: 504, statusText: 'Gateway Timeout' });
          });
        })
    );
    return;
  }

  // Cache First strategy for static assets (images, fonts, etc.)
  event.respondWith(
    caches.match(request)
      .then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }

        // Otherwise fetch from network
        return fetch(request)
          .then((response) => {
            // Don't cache non-successful responses
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Clone the response
            const responseToCache = response.clone();

            // Cache dynamic content
            caches.open(DYNAMIC_CACHE)
              .then((cache) => {
                cache.put(request, responseToCache);
              });

            return response;
          })
          .catch(() => {
            // Return offline page for navigation requests
            if (request.mode === 'navigate') {
              return caches.match('/index.html');
            }
            // Same rule as above: never let this chain resolve to undefined.
            return new Response('', { status: 504, statusText: 'Gateway Timeout' });
          });
      })
  );
});

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync') {
    event.waitUntil(
      // Handle offline actions when connection is restored
      handleBackgroundSync()
    );
  }
});

async function handleBackgroundSync() {
  // Implement offline action handling here
  console.log('Background sync triggered');
}

// Push notifications
self.addEventListener('push', (event) => {
  if (event.data) {
    const data = event.data.json();
    const options = {
      body: data.body,
      icon: '/sp.png',
      badge: '/sp.png',
      vibrate: [100, 50, 100],
      data: {
        dateOfArrival: Date.now(),
        primaryKey: 1
      }
    };

    event.waitUntil(
      self.registration.showNotification(data.title, options)
    );
  }
});

// Notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow('/')
  );
});
