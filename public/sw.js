const CACHE_NAME = 'be-web-v3';
const SHELL_URLS = [
  '/',
  '/logo.png',
  '/icons.svg',
  '/manifest.webmanifest',
  '/data/fe_jesus.json',
  '/data/fe_jesus_supplement.json',
  '/data/himnos.json',
  '/data/ja_ideals.json',
  '/data/material_apoyo.json',
];
const CACHEABLE_API_HOSTS = new Set(['bolls.life', 'bible.helloao.org', 'sabbath-school.adventech.io']);

// Precachea únicamente el app shell mínimo para arranque offline rápido
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting()));
});

// Limpia solo cachés antiguos del shell, preservando be-bibles-v1
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('be-web-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(fallbackUrl ?? request, response.clone());
    return response;
  } catch {
    return (await cache.match(request)) || (fallbackUrl ? await cache.match(fallbackUrl) : undefined) || Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, '/'));
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith('/data/') && url.pathname.endsWith('.json')) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (url.origin === self.location.origin && url.pathname !== '/sw.js') {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (CACHEABLE_API_HOSTS.has(url.hostname) && !url.pathname.startsWith('/static/translations/')) {
    event.respondWith(networkFirst(request));
  }
});
