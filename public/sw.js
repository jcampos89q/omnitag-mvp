// Service Worker PWA + Instant Launch Splash + Notificaciones Push Flotantes de OmniTag
const CACHE_NAME = 'omnitag-pwa-v5'
const LAUNCH_SHELL_PATH = '/app-launch'
const PRECACHE_ASSETS = [
  LAUNCH_SHELL_PATH,
  '/icon-192x192.png',
  '/icon-512x512.png',
  '/icon-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/logo-light.png',
]

self.addEventListener('install', function (event) {
  self.skipWaiting()
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        PRECACHE_ASSETS.map(function (asset) {
          return cache.add(asset).catch(function () {})
        })
      )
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
        ? self.registration.navigationPreload.disable().catch(function () {})
        : Promise.resolve(),
    ]).then(function () {
      return self.clients.claim()
    })
  )
})

// 1. /app-launch (start_url de la PWA en Android e iOS): respuesta instantánea <10ms desde memoria local (Stale-While-Revalidate)
// 2. Iconos estáticos: Cache-First
// 3. /dashboard y rutas dinámicas/RSC: pasan directo al socket HTTP/2 sin bloqueo del Service Worker
self.addEventListener('fetch', function (event) {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // Solo para la navegación inicial /app-launch (no peticiones RSC)
  if (url.pathname === LAUNCH_SHELL_PATH && req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE_NAME).then(function (cache) {
        return cache.match(LAUNCH_SHELL_PATH).then(function (cached) {
          const networkFetch = fetch(req)
            .then(function (res) {
              if (res && res.status === 200) {
                cache.put(LAUNCH_SHELL_PATH, res.clone())
              }
              return res
            })
            .catch(function () {
              return cached
            })
          return cached || networkFetch
        })
      })
    )
    return
  }

  if (url.pathname !== LAUNCH_SHELL_PATH && PRECACHE_ASSETS.includes(url.pathname)) {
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
