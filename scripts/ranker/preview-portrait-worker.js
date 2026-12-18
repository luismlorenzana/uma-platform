
const cacheName = 'uma-ranker-preview-portraits-v1'
const prefix = '/api/ranker/preview/portrait/v1/'

self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

async function portrait(request) {
  let cache
  try {
    cache = await caches.open(cacheName)
    const stored = await cache.match(request)
    if (stored) return stored
  } catch { /* The regular HTTP cache still works if Cache Storage is unavailable. */ }
  const response = await fetch(request)
  if (response.ok && response.headers.get('Content-Type') === 'image/webp') {
    await cache?.put(request, response.clone()).catch(() => undefined)
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method === 'GET' && url.origin === self.location.origin && url.pathname.startsWith(prefix)) {
    event.respondWith(portrait(request))
  }
})
