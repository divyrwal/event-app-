const CACHE_NAME = 'aiu-vc-meet-v1';
const OFFLINE_URLS = ['/', '/guest', '/manifest.json', '/assets/iul-logo-white.png', '/assets/aiu-logo-white.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(OFFLINE_URLS)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || event.request.url.includes('/api/')) return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request).then((res) => res || caches.match('/')))
  );
});

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : { title: 'AIU VC Meet Update', body: 'New event update available.' };
  event.waitUntil(
    self.registration.showNotification(data.title || 'AIU VC Meet Update', {
      body: data.body || '',
      icon: '/assets/aiu-logo.png',
    })
  );
});
