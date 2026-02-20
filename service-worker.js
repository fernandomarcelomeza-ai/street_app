const CACHE_NAME = 'street-monkey-cache-v1';
const URLS_TO_CACHE = [
  '/',
  '/index.html',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        return cache.addAll(URLS_TO_CACHE);
      })
  );
  self.skipWaiting();
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        if (response) {
          return response;
        }
        return fetch(event.request);
      })
  );
});

// NEW V17 - Handle push notifications from a server (future-proof)
self.addEventListener('push', event => {
  const data = event.data ? event.data.json() : { title: 'Notificación', body: 'Algo nuevo ha ocurrido.' };
  
  const options = {
    body: data.body,
    icon: '/favicon.svg',
    badge: '/favicon.svg',
    vibrate: [200, 100, 200]
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// NEW V17 - Handle notifications sent from the client-side script
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'show-notification') {
    const { title, body } = event.data;
    const options = {
      body: body,
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      vibrate: [300, 100, 400],
    };
    event.waitUntil(self.registration.showNotification(title, options));
  }
});


self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow('/')
  );
});