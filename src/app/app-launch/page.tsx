'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function AppLaunchSplashPage() {
  const router = useRouter()

  useEffect(() => {
    // Sincronizar barra de estado superior con el fondo oscuro #0f172a mientras dura el Splash
    const themeMeta = document.querySelector('meta[name="theme-color"]')
    const prevColor = themeMeta?.getAttribute('content') || '#ffffff'
    themeMeta?.setAttribute('content', '#0f172a')

    // Navegación cliente RSC: mantiene este Splash pintado en pantalla sin parpadeo blanco
    // hasta el milisegundo exacto en que /dashboard (o /login) está listo para mostrarse.
    router.replace('/dashboard')

    // Respaldo de seguridad ante pérdida temporal de red o cambio de versión de build
    const fallbackTimer = window.setTimeout(() => {
      window.location.replace('/dashboard')
    }, 6500)

    return () => {
      window.clearTimeout(fallbackTimer)
      themeMeta?.setAttribute('content', prevColor)
    }
  }, [router])

  return (
    <div className="fixed inset-0 z-50 bg-[#0f172a] text-white flex flex-col items-center justify-between select-none overflow-hidden">
      {/* Espaciador superior */}
      <div className="h-16" />

      {/* Centro idéntico al Splash Nativo de Android e iOS */}
      <div className="relative flex flex-col items-center justify-center">
        {/* Halo suave índigo detrás del logo */}
        <div className="absolute w-60 h-60 rounded-full bg-indigo-500/15 blur-2xl pointer-events-none" />

        {/* Tarjeta blanca redondeada con el logo (escala 1:1 con el splash del sistema) */}
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-[23px] sm:rounded-[27px] bg-white shadow-2xl flex items-center justify-center p-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon-512x512.png"
            alt="OmniTag"
            className="w-full h-full object-contain"
            fetchPriority="high"
          />
        </div>

        {/* Barra de carga sutil y fluida debajo del icono */}
        <div className="mt-7 w-28 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-linear-to-r from-indigo-400 via-purple-400 to-indigo-300 animate-[splashSlide_1.1s_ease-in-out_infinite]" />
        </div>
      </div>

      {/* Marca inferior idéntica a la ubicación nativa de Android e iOS */}
      <div className="pb-[calc(3.25rem+env(safe-area-inset-bottom))] text-center">
        <span className="text-lg font-bold tracking-tight text-white">OmniTag</span>
      </div>

      <style>{`
        @keyframes splashSlide {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(100%); }
          100% { transform: translateX(200%); }
        }
      `}</style>
    </div>
  )
}
