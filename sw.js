const CACHE_NAME = 'apex-engine-cache-v5.7.5';
const CDN_CACHE_NAME = 'apex-cdn-cache-v1';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icon-512.png',
  './core-data.js',
  './core.js',
  './core-sync.js',
  './engine.js',
  './engine-analytics.js',
  './actions.js',
  './actions-workout.js',
  './actions-manage.js',
  './nutrition.js',
  './views-helpers.js',
  './views-logger.js',
  './views-modals.js',
  './views-manage.js',
  './views-settings.js',
  './views-insights.js',
  './views.js',
  './rts-hanley.js',
  './plan-generator.js',
  './bp-vitals.js',
  './apex-intelligence.js'
];

const CACHEABLE_CDN_HOSTS = new Set([
  'cdn.tailwindcss.com',
  'cdn.jsdelivr.net',
  'unpkg.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        APP_SHELL.map((url) =>
          fetch(url, { cache: 'no-cache' })
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      )
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME && k !== CDN_CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 1. Stale-while-revalidate for allowlisted static CDN assets (Tailwind, Supabase SDK, QR, Fonts)
  if (url.origin !== self.location.origin) {
    if (!CACHEABLE_CDN_HOSTS.has(url.hostname)) return;
    event.respondWith(
      caches.open(CDN_CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const networkFetch = fetch(req)
            .then((res) => {
              if (res && (res.ok || res.type === 'opaque')) {
                cache.put(req, res.clone());
              }
              return res;
            })
            .catch(() => cached);
          return cached || networkFetch;
        })
      )
    );
    return;
  }

  // 2. Network-first with cache fallback (including ignoreSearch for versioned scripts) for same-origin assets
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => hit || caches.match(req, { ignoreSearch: true }))
      )
  );
});