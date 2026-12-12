// Service Worker PWA + Notificaciones Push Flotantes de OmniTag
const CACHE_NAME = 'omnitag-pwa-v3'
const PRECACHE_ASSETS = [
  '/icon-192x192.png',
  '/icon-512x512.png',
  '/icon-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/logo-light.png',
]

const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>Sin conexión • OmniTag</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f8fafc;
      color: #0f172a;
    }
    .card {
      width: 100%;
      max-width: 380px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 24px;
      padding: 28px 24px;
      text-align: center;
      box-shadow: 0 20px 40px -15px rgba(15, 23, 42, 0.08);
    }
    img { width: 56px; height: 56px; border-radius: 16px; margin-bottom: 16px; }
    h1 { font-size: 18px; font-weight: 800; margin-bottom: 8px; }
    p { font-size: 13px; color: #64748b; line-height: 1.5; margin-bottom: 20px; }
    button {
      width: 100%;
      border: 0;
      border-radius: 14px;
      background: #0f172a;
      color: #ffffff;
      font-weight: 700;
      font-size: 14px;
      padding: 13px 16px;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="card">
    <img src="/icon-192x192.png" alt="OmniTag" />
    <h1>Estás sin conexión a Internet</h1>
    <p>Revisa tu señal Wi-Fi o datos móviles y vuelve a intentarlo para sincronizar tu panel en tiempo real.</p>
    <button onclick="window.location.reload()">Reintentar conexión</button>
  </div>
</body>
</html>`

self.addEventListener('install', function (event) {
  self.skipWaiting()
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(PRECACHE_ASSETS).catch(function () {})
    })
  )
})

self.addEventListener('activate', function (event) {
  event.waitUntil(
    Promise.all([
      caches.keys().then(function (keys) {
        return Promise.all(
          keys
            .filter(function (k) {
              return k !== CACHE_NAME
            })
            .map(function (k) {
              return caches.delete(k)
            })
        )
      }),
      self.registration.navigationPreload
        ? self.registration.navigationPreload.enable().catch(function () {})
        : Promise.resolve(),
    ]).then(function () {
      return self.clients.claim()
    })
  )
})

self.addEventListener('fetch', function (event) {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/_next/webpack-hmr') ||
    req.headers.get('RSC') === '1'
  ) {
    return
  }

  // Navegación HTML: Navigation Preload paralelo (0ms bloqueo de arranque en iOS/Android) + fallback offline
  if (req.mode === 'navigate') {
    event.respondWith(
      Promise.resolve(event.preloadResponse)
        .then(function (preloaded) {
          return preloaded || fetch(req)
        })
        .catch(function () {
          return new Response(OFFLINE_HTML, {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          })
        })
    )
    return
  }

  // Iconos y estáticos precacheados: Cache-first con actualización en red
  if (PRECACHE_ASSETS.includes(url.pathname)) {
    event.respondWith(
      caches.match(req).then(function (cached) {
        return (
          cached ||
          fetch(req).then(function (res) {
            if (res && res.status === 200) {
              const clone = res.clone()
              caches.open(CACHE_NAME).then(function (c) {
                c.put(req, clone)
              })
            }
            return res
          })
        )
      })
    )
  }
})

// Notificaciones Web Push Flotantes
self.addEventListener('push', function (event) {
  let data = {
    title: 'OmniTag Notificación',
    body: 'Tienes nueva actividad en tu panel.',
    icon: '/icon-192x192.png',
    url: '/dashboard',
  }

  try {
    if (event.data) {
      const payload = event.data.json()
      data = { ...data, ...payload }
    }
  } catch (err) {
    console.error('Error parseando payload de notificacion push:', err)
  }

  const options = {
    body: data.body,
    icon: data.icon || '/icon-192x192.png',
    badge: '/icon-192x192.png',
    vibrate: [200, 100, 200, 100, 200],
    data: {
      url: data.url || '/dashboard',
    },
    actions: [{ action: 'open', title: 'Abrir OmniTag' }],
  }

  event.waitUntil(self.registration.showNotification(data.title, options))
})

self.addEventListener('notificationclick', function (event) {
  event.notification.close()

  const targetUrl = event.notification.data?.url || '/dashboard'

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i]
        if (client.url.includes(targetUrl) && 'focus' in client) {
          return client.focus()
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl)
      }
    })
  )
})
