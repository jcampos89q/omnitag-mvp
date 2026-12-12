'use client'

import { useEffect } from 'react'

declare global {
  interface Window {
    __omnitagDeferredPwaPrompt?: any
  }
}

export default function PwaServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      window.__omnitagDeferredPwaPrompt = e
      window.dispatchEvent(new Event('omnitag-pwa-prompt-ready'))
    }

    const handleAppInstalled = () => {
      window.__omnitagDeferredPwaPrompt = null
      window.dispatchEvent(new Event('omnitag-pwa-installed'))
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch((err) => console.warn('SW registration skipped:', err))
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  return null
}
