'use client'

import { useState, useEffect, useCallback } from 'react'
import { Download, Share, PlusSquare, MoreVertical, Smartphone, X, CheckCircle2 } from 'lucide-react'

export function triggerPwaInstallModal() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('omnitag-open-pwa-install'))
  }
}

export default function PwaInstallPrompt() {
  const [isStandalone, setIsStandalone] = useState(false)
  const [isDismissed, setIsDismissed] = useState(true)
  const [showManualModal, setShowManualModal] = useState(false)
  const [platform, setPlatform] = useState<'ios' | 'android' | 'other'>('other')
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)

  const runNativePrompt = useCallback(async (promptEvent: any) => {
    if (!promptEvent) return false
    try {
      promptEvent.prompt()
      const { outcome } = await promptEvent.userChoice
      if (outcome === 'accepted') {
        setIsDismissed(true)
        setShowManualModal(false)
      }
      window.__omnitagDeferredPwaPrompt = null
      setDeferredPrompt(null)
      return true
    } catch {
      return false
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const checkStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true

    if (checkStandalone()) {
      setIsStandalone(true)
      return
    }

    const dismissed = localStorage.getItem('omnitag_pwa_dismissed')
    if (!dismissed) {
      setIsDismissed(false)
    }

    const ua = window.navigator.userAgent.toLowerCase()
    const isIos =
      /iphone|ipad|ipod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    const isAndroid = /android/.test(ua)

    if (isIos) {
      setPlatform('ios')
    } else if (isAndroid) {
      setPlatform('android')
    } else {
      setPlatform('other')
    }

    // Recuperar prompt capturado globalmente antes de montar este componente
    if (window.__omnitagDeferredPwaPrompt) {
      setDeferredPrompt(window.__omnitagDeferredPwaPrompt)
    }

    const syncGlobalPrompt = () => {
      if (window.__omnitagDeferredPwaPrompt) {
        setDeferredPrompt(window.__omnitagDeferredPwaPrompt)
      }
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      window.__omnitagDeferredPwaPrompt = e
      setDeferredPrompt(e)
    }

    const handleInstalled = () => {
      setIsStandalone(true)
      setIsDismissed(true)
      setShowManualModal(false)
    }

    const handleOpenInstallRequest = async () => {
      const activePrompt = window.__omnitagDeferredPwaPrompt
      if (activePrompt) {
        const handled = await runNativePrompt(activePrompt)
        if (handled) return
      }
      setShowManualModal(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('omnitag-pwa-prompt-ready', syncGlobalPrompt)
    window.addEventListener('appinstalled', handleInstalled)
    window.addEventListener('omnitag-pwa-installed', handleInstalled)
    window.addEventListener('omnitag-open-pwa-install', handleOpenInstallRequest)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('omnitag-pwa-prompt-ready', syncGlobalPrompt)
      window.removeEventListener('appinstalled', handleInstalled)
      window.removeEventListener('omnitag-pwa-installed', handleInstalled)
      window.removeEventListener('omnitag-open-pwa-install', handleOpenInstallRequest)
    }
  }, [runNativePrompt])

  const handleDismiss = () => {
    setIsDismissed(true)
    localStorage.setItem('omnitag_pwa_dismissed', 'true')
  }

  const handleInstallClick = async () => {
    const activePrompt = deferredPrompt || window.__omnitagDeferredPwaPrompt
    if (activePrompt) {
      await runNativePrompt(activePrompt)
    } else {
      setShowManualModal(true)
    }
  }

  if (isStandalone) return null

  return (
    <>
      {!isDismissed && (
        <div className="relative overflow-hidden bg-linear-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-4 sm:p-5 rounded-2xl shadow-lg border border-indigo-500/30 animate-in fade-in slide-in-from-top-2">
          <button
            type="button"
            onClick={handleDismiss}
            className="absolute top-2.5 right-2.5 text-gray-400 hover:text-white p-1.5 rounded-xl transition cursor-pointer"
            title="Cerrar aviso"
            aria-label="Cerrar aviso"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 pr-6">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0 text-indigo-300">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <h4 className="font-extrabold text-xs sm:text-sm text-white">
                    Instala la App en tu Teléfono
                  </h4>
                  <span className="text-[9px] bg-emerald-400 text-slate-950 px-2 py-0.5 rounded-full font-black uppercase tracking-wider shrink-0">
                    PWA Oficial
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-indigo-200/90 mt-0.5 leading-relaxed max-w-xl">
                  Abre tu panel en pantalla completa en 1 toque y recibe alertas instantáneas de reseñas, quejas y clientes.
                </p>
              </div>
            </div>

            <div className="w-full sm:w-auto shrink-0 flex items-center gap-2">
              {deferredPrompt ? (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="w-full sm:w-auto justify-center bg-white hover:bg-indigo-50 text-slate-950 font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-indigo-600" />
                  <span>Instalar App Ahora</span>
                </button>
              ) : platform === 'ios' ? (
                <button
                  type="button"
                  onClick={() => setShowManualModal(true)}
                  className="w-full sm:w-auto justify-center bg-white/15 hover:bg-white/25 border border-white/20 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <PlusSquare className="w-4 h-4 text-indigo-300" />
                  <span>Cómo instalar en iPhone</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowManualModal(true)}
                  className="w-full sm:w-auto justify-center bg-white/15 hover:bg-white/25 border border-white/20 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-indigo-300" />
                  <span>Agregar a Inicio</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Paso a Paso (Bottom-sheet en móvil) para iPhone / Android */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          <div
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
            onClick={() => setShowManualModal(false)}
          />
          <div className="relative z-10 w-full sm:max-w-md bg-white text-gray-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-gray-200 p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] space-y-4 animate-in slide-in-from-bottom-4 duration-200">
            <div className="w-10 h-1.5 bg-gray-200 rounded-full mx-auto sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-gray-950">Instalar como App Móvil</h3>
                  <p className="text-xs text-gray-500">Acceso directo en tu pantalla de inicio</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="p-2 rounded-xl bg-gray-100 text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {platform === 'ios' ? (
              <div className="space-y-2.5 text-xs">
                <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-black flex items-center justify-center shrink-0">
                    1
                  </span>
                  <p className="text-gray-700 leading-relaxed">
                    En Safari, toca el botón <b>Compartir</b>{' '}
                    <span className="inline-flex items-center gap-1 bg-white border border-gray-200 px-1.5 py-0.5 rounded-md font-bold text-gray-900">
                      <Share className="w-3.5 h-3.5 text-blue-600" />
                    </span>{' '}
                    en la barra del navegador.
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-black flex items-center justify-center shrink-0">
                    2
                  </span>
                  <p className="text-gray-700 leading-relaxed">
                    Desliza hacia abajo y elige{' '}
                    <span className="inline-flex items-center gap-1 bg-white border border-gray-200 px-1.5 py-0.5 rounded-md font-bold text-gray-900">
                      <PlusSquare className="w-3.5 h-3.5 text-indigo-600" /> Agregar a inicio
                    </span>
                    .
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-emerald-900 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Toca "Agregar" arriba a la derecha y ábrela desde tu inicio.</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs">
                {deferredPrompt ? (
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="w-full py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Instalar Aplicación en 1 Toque</span>
                  </button>
                ) : (
                  <>
                    <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-black flex items-center justify-center shrink-0">
                        1
                      </span>
                      <p className="text-gray-700 leading-relaxed">
                        Toca el menú de 3 puntos{' '}
                        <span className="inline-flex items-center gap-0.5 bg-white border border-gray-200 px-1.5 py-0.5 rounded-md font-bold text-gray-900">
                          <MoreVertical className="w-3.5 h-3.5" />
                        </span>{' '}
                        arriba a la derecha en Chrome.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-black flex items-center justify-center shrink-0">
                        2
                      </span>
                      <p className="text-gray-700 leading-relaxed">
                        Selecciona <b>"Instalar aplicación"</b> o <b>"Agregar a la pantalla principal"</b>.
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowManualModal(false)}
              className="w-full py-3 rounded-xl bg-gray-900 text-white font-bold text-xs cursor-pointer hover:bg-gray-800 transition"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  )
}
