'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { 
  Star, 
  ShieldCheck, 
  Plus, 
  Link as LinkIcon, 
  Trash2, 
  QrCode, 
  Sparkles, 
  HelpCircle, 
  ExternalLink,
  MessageSquareWarning,
  CheckCircle2,
  Coffee,
  UserCircle,
  Gift,
  Globe,
  ArrowRight,
  Zap,
  Wifi,
  Radio,
  AlertCircle,
  Disc,
  Building2,
  BarChart3,
  Loader2
} from 'lucide-react'
import { createDevice, deleteDevice, toggleReviewFilter, claimPhysicalPlate } from './actions'
import ProFeatureModal from '@/components/ProFeatureModal'
import NfcCardWriterModal from '@/components/NfcCardWriterModal'
import GooglePlaceSearchInput, { PlaceDetails } from '@/components/GooglePlaceSearchInput'

interface DevicesManagerProps {
  devices: any[]
  vcard?: any
  menu?: any
  loyalty?: any
  wheel?: any
  isPro?: boolean
  accountType?: string
  hasReviewPlate?: boolean
  isSubClient?: boolean
}

export default function DevicesManager({ 
  devices,
  vcard,
  menu,
  loyalty,
  wheel,
  isPro = false,
  accountType = 'business',
  hasReviewPlate = false,
  isSubClient = false
}: DevicesManagerProps) {
  const [deviceType, setDeviceType] = useState<string>('tap_to_rate')
  const [reviewFilter, setReviewFilter] = useState<boolean>(true)
  const [showGoogleHelp, setShowGoogleHelp] = useState<boolean>(false)
  const [showProModal, setShowProModal] = useState<boolean>(false)
  const [proModalFeature, setProModalFeature] = useState({ name: '', desc: '' })
  const [showClaimPlateModal, setShowClaimPlateModal] = useState<boolean>(false)

  // Estado del Grabador Web NFC
  const [showNfcWriter, setShowNfcWriter] = useState<boolean>(false)
  const [nfcWriterUrl, setNfcWriterUrl] = useState<string>('')
  const [nfcWriterTitle, setNfcWriterTitle] = useState<string>('')

  const openNfcWriter = (targetUrl: string, title: string) => {
    setNfcWriterUrl(targetUrl)
    setNfcWriterTitle(title)
    setShowNfcWriter(true)
  }

  // Lista local de dispositivos para reactividad inmediata al conmutar el filtro
  const [devicesList, setDevicesList] = useState(devices)
  const [togglingDeviceId, setTogglingDeviceId] = useState<string | null>(null)
  const [toggleSuccessMsg, setToggleSuccessMsg] = useState<string | null>(null)

  useEffect(() => {
    setDevicesList(devices)
  }, [devices])

  const handleToggleFilter = async (deviceId: string) => {
    const targetDevice = devicesList.find(d => d.id === deviceId)
    // Si no tiene acceso PRO ni hardware habilitado (Placa o vCard activa) y va a intentar activarlo
    if (!isPro && !hasReviewPlate && !targetDevice?.review_filter_enabled) {
      setProModalFeature({
        name: 'Escudo Anti-Quejas para Google Reviews',
        desc: 'El filtro inteligente de reseñas de 5 estrellas y el libro digital de quejas privadas es una función exclusiva del Plan PRO.'
      })
      setShowProModal(true)
      return
    }

    setTogglingDeviceId(deviceId)
    // Actualización optimista inmediata en UI
    setDevicesList(prev => prev.map(d => {
      if (d.id === deviceId) {
        return { ...d, review_filter_enabled: !d.review_filter_enabled }
      }
      return d
    }))

    try {
      const res = await toggleReviewFilter(deviceId)
      if (res?.success) {
        setToggleSuccessMsg(res.enabled 
          ? '🛡️ ¡Escudo Anti-Quejas activado para esta placa!' 
          : '⚡ Escudo desactivado: Los clientes irán 100% directo a Google Maps.')
        setTimeout(() => setToggleSuccessMsg(null), 4000)
      }
    } catch (err: any) {
      // Revertir en caso de error
      setDevicesList(prev => prev.map(d => {
        if (d.id === deviceId) {
          return { ...d, review_filter_enabled: !d.review_filter_enabled }
        }
        return d
      }))
      alert(err?.message || 'Error al cambiar el filtro de reseñas')
    } finally {
      setTogglingDeviceId(null)
    }
  }

  // Estado de negocio de Google Maps seleccionado
  const [googlePlace, setGooglePlace] = useState<PlaceDetails | null>(null)

  const handleCreateSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const tapToRateCount = devices.filter(d => d.device_type === 'tap_to_rate').length
    const reachedBasicLimit = deviceType === 'tap_to_rate' ? tapToRateCount >= 1 : devices.length >= 1

    // Si no es PRO y ya alcanzó su cupo incluido (1 enlace de reseñas Google incluido con vCard/Placa)
    if (!isPro && reachedBasicLimit) {
      e.preventDefault()
      setProModalFeature({
        name: 'Placas NFC & QRs Ilimitados',
        desc: 'Tu cuenta incluye 1 enlace activo de Reseñas Google. Con OmniTag PRO puedes registrar todas las placas de mostrador, mesas y puntos de contacto que necesites.'
      })
      setShowProModal(true)
      return
    }

    // Si no es PRO ni cuenta con hardware activo (vCard o Placa) y seleccionó el filtro inteligente
    if (!isPro && !hasReviewPlate && reviewFilter && deviceType === 'tap_to_rate') {
      e.preventDefault()
      setProModalFeature({
        name: 'Escudo Anti-Quejas para Google Reviews',
        desc: 'El filtro inteligente de reseñas de 5 estrellas y el libro digital de quejas privadas es una función exclusiva del Plan PRO.'
      })
      setShowProModal(true)
      return
    }
  }

  return (
    <div className="space-y-8">
      {/* 1. EXPLICACIÓN VISUAL: CÓMO FUNCIONA EL ESCUDO DE RESEÑAS DE GOOGLE */}
      <div className="bg-linear-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-200/80 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
            <Star className="w-5 h-5 fill-white" />
          </div>
          <div>
            <h3 className="font-extrabold text-gray-900 text-base">
              ¿Cómo funciona el Escudo Inteligente de Reseñas de Google?
            </h3>
            <p className="text-xs text-gray-600">
              Filtra automáticamente la experiencia del cliente antes de que llegue a Google Maps:
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-3.5 bg-white rounded-xl border border-emerald-200 shadow-2xs flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
              <Star className="w-4 h-4 fill-emerald-600 text-emerald-600" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-emerald-900">3 a 5 Estrellas (Clientes Satisfechos)</h4>
              <p className="text-[11px] text-gray-600 mt-0.5">
                Se envía directo a tu ficha de <b>Google Maps</b> para que publique su reseña pública.
              </p>
            </div>
          </div>

          <div className="p-3.5 bg-white rounded-xl border border-amber-200 shadow-2xs flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-4 h-4 text-amber-700" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                <span>1 o 2 Estrellas (Quejas Privadas)</span>
                {!isPro && !hasReviewPlate && (
                  <span className="text-[9px] bg-purple-100 text-purple-800 font-extrabold px-1.5 py-0.2 rounded">
                    PRO
                  </span>
                )}
              </h4>
              <p className="text-[11px] text-gray-600 mt-0.5">
                Abre un <b>buzón privado</b> en OmniTag para resolver la inconformidad internamente sin dañar tu puntaje en Google.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* BANNER: ESTADO DE PLACAS FÍSICAS DE RESEÑAS */}
      {hasReviewPlate || devices.length > 0 || accountType === 'review_plate' ? (
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 text-white p-5 rounded-2xl border border-amber-500/30 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Placa NFC de Reseñas Activa
            </div>
            <h3 className="text-base font-extrabold text-white">
              {devices.length > 0 && devices[0]?.business_name 
                ? devices[0].business_name 
                : 'Tu Placa Tap-to-Rate está Vinculada'}
            </h3>
            <p className="text-xs text-gray-300 max-w-xl leading-relaxed">
              Tu placa física para mostrador está protegiendo tu reputación con el Escudo 5★. Al acercar un teléfono celular, los clientes calificarán tu negocio directamente en Google Maps.
            </p>
          </div>
          {devices.length > 0 && devices[0]?.tag_id && (
            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto flex-wrap sm:flex-nowrap">
              <button
                type="button"
                onClick={() => setShowClaimPlateModal(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-black font-extrabold px-3.5 py-2.5 rounded-xl text-xs transition shadow-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Vincular Otra Placa</span>
              </button>
              <a
                href={`/r/${devices[0].tag_id}`}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-extrabold px-3.5 py-2.5 rounded-xl text-xs transition border border-white/20"
              >
                Probar mi Placa
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>
      ) : isSubClient ? (
        <div className="bg-linear-to-r from-gray-950 via-slate-900 to-indigo-950 text-white p-5 rounded-2xl border border-indigo-500/30 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Escudo 5★ y Enlaces Inteligentes
            </div>
            <h3 className="text-base font-extrabold text-white">Escudo Anti-Quejas & Códigos de Mostrador</h3>
            <p className="text-xs text-gray-300 max-w-xl">
              Genera tu enlace y código QR inteligente con Escudo Anti-Quejas para imprimirlo en displays de mesa o programarlo en cualquier sticker o chip NFC compatible con tu teléfono celular.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto">
            <Link
              href="/dashboard/qr-studio"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black px-4 py-2.5 rounded-xl text-xs transition shadow-md"
            >
              <QrCode className="w-4 h-4" />
              <span>Diseñar QR de Mesa</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="bg-linear-to-r from-gray-950 via-gray-900 to-black text-white p-5 rounded-2xl border border-gray-800 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" /> Generador de QR & Enlaces Inteligentes
            </div>
            <h3 className="text-base font-extrabold text-white">Diseña Códigos QR de Alta Definición</h3>
            <p className="text-xs text-gray-300 max-w-xl">
              Genera códigos QR HD con el logotipo de tu negocio para imprimir en tus mesas, mostradores o vitrinas. Tus clientes escanean y acceden directamente a tu menú, agenda, ruleta o perfil de reseñas.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto">
            <Link
              href="/dashboard/qr-studio"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-black px-4 py-2.5 rounded-xl text-xs transition shadow-md"
            >
              <QrCode className="w-4 h-4" />
              <span>Crear Código QR HD</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {/* 2. FORMULARIO PARA REGISTRAR O VINCULAR UNA PLACA NFC (Solo para Administradores y Empresas generales) */}
      {accountType !== 'review_plate' && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
              <Plus className="w-5 h-5 text-purple-600" /> Vincular Nueva Placa NFC o Enlace Inteligente
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Elige qué función deseas que se abra cuando los clientes toquen o escaneen esta placa física.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => openNfcWriter(vcard ? `https://www.omnitag.site/v/${vcard.slug}` : 'https://www.omnitag.site', 'Mi Tarjeta NFC')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-3.5 py-2 rounded-xl text-xs transition flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>📲 Grabar Chip NFC</span>
            </button>

            {!isPro && (
              <span className="text-xs font-bold text-gray-600 bg-gray-100 px-3 py-2 rounded-xl">
                Límite: {devices.length}/1 Placa
              </span>
            )}
          </div>
        </div>

        <form action={createDevice} onSubmit={handleCreateSubmit} className="space-y-5">
          {/* Selector de Tipo de Placa */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
              1. Selecciona el Propósito de esta Placa:
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => setDeviceType('tap_to_rate')}
                className={`p-3 rounded-xl border text-xs font-bold text-left transition cursor-pointer flex flex-col justify-between ${
                  deviceType === 'tap_to_rate'
                    ? 'border-black bg-black text-white shadow-xs'
                    : 'border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" /> Google Reviews
                </span>
                <span className="text-[10px] opacity-75 font-normal mt-1">Con Escudo Anti-Quejas</span>
              </button>

              <button
                type="button"
                onClick={() => setDeviceType('vcard')}
                className={`p-3 rounded-xl border text-xs font-bold text-left transition cursor-pointer flex flex-col justify-between ${
                  deviceType === 'vcard'
                    ? 'border-black bg-black text-white shadow-xs'
                    : 'border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <UserCircle className="w-4 h-4 text-blue-500" /> Mi vCard Digital
                </span>
                <span className="text-[10px] opacity-75 font-normal truncate mt-1">{vcard?.slug || 'Tu tarjeta'}</span>
              </button>

              <button
                type="button"
                onClick={() => setDeviceType('menu')}
                className={`p-3 rounded-xl border text-xs font-bold text-left transition cursor-pointer flex flex-col justify-between ${
                  deviceType === 'menu'
                    ? 'border-black bg-black text-white shadow-xs'
                    : 'border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Coffee className="w-4 h-4 text-amber-600" /> Menú / Catálogo
                </span>
                <span className="text-[10px] opacity-75 font-normal truncate mt-1">{menu?.name || 'Tu catálogo'}</span>
              </button>

              <button
                type="button"
                onClick={() => setDeviceType('loyalty')}
                className={`p-3 rounded-xl border text-xs font-bold text-left transition cursor-pointer flex flex-col justify-between ${
                  deviceType === 'loyalty'
                    ? 'border-black bg-black text-white shadow-xs'
                    : 'border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-purple-500" /> Fidelización
                </span>
                <span className="text-[10px] opacity-75 font-normal truncate mt-1">{loyalty?.name || 'Tarjeta sellos'}</span>
              </button>

              <button
                type="button"
                onClick={() => setDeviceType('wheel')}
                className={`p-3 rounded-xl border text-xs font-bold text-left transition cursor-pointer flex flex-col justify-between ${
                  deviceType === 'wheel'
                    ? 'border-black bg-black text-white shadow-xs'
                    : 'border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Disc className="w-4 h-4 text-amber-500" /> Ruleta de Premios
                </span>
                <span className="text-[10px] opacity-75 font-normal truncate mt-1">{wheel?.name || 'Gira y Gana'}</span>
              </button>

              <button
                type="button"
                onClick={() => setDeviceType('wifi')}
                className={`p-3 rounded-xl border text-xs font-bold text-left transition cursor-pointer flex flex-col justify-between ${
                  deviceType === 'wifi'
                    ? 'border-black bg-black text-white shadow-xs'
                    : 'border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Wifi className="w-4 h-4 text-purple-600" /> Conexión Wi-Fi
                </span>
                <span className="text-[10px] opacity-75 font-normal truncate mt-1">Placa NFC para clientes</span>
              </button>
            </div>

            <input type="hidden" name="device_type" value={deviceType} />
          </div>

          {/* Campo de URL según tipo */}
          {deviceType === 'tap_to_rate' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5 flex items-center justify-between">
                  <span>Busca tu Negocio en Google Maps</span>
                  <span className="text-[11px] font-normal text-amber-700 lowercase">
                    Búsqueda oficial en vivo
                  </span>
                </label>
                <GooglePlaceSearchInput
                  onPlaceSelected={(place) => {
                    setGooglePlace(place)
                  }}
                  initialPlace={googlePlace}
                />
              </div>

              {/* Campos ocultos para capturar datos en formData */}
              <input 
                type="hidden" 
                name="redirect_url" 
                value={googlePlace?.direct_review_url || ''} 
                required 
              />
              <input type="hidden" name="place_id" value={googlePlace?.place_id || ''} />
              <input type="hidden" name="business_name" value={googlePlace?.name || ''} />
              <input type="hidden" name="business_address" value={googlePlace?.formatted_address || ''} />
              <input type="hidden" name="business_phone" value={googlePlace?.formatted_phone_number || ''} />
              <input type="hidden" name="google_types" value={JSON.stringify(googlePlace?.types || [])} />

              {!googlePlace && (
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs text-gray-500">
                  💡 <b>Tip:</b> Escribe el nombre de tu empresa (ej. tu restaurante, clínica o taller). Al seleccionarlo de la lista, el enlace de reseña y los datos se rellenarán automáticamente sin que tengas que copiar ningún enlace.
                </div>
              )}

              <div className="pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
                  <input 
                    type="checkbox" 
                    name="review_filter" 
                    checked={reviewFilter}
                    onChange={(e) => {
                      if (!isPro && !hasReviewPlate && e.target.checked) {
                        setProModalFeature({
                          name: 'Escudo Anti-Quejas para Google Reviews',
                          desc: 'El filtro inteligente de reseñas y el buzón privado es una función incluida en tu vCard NFC, Placa Física o Plan PRO.'
                        })
                        setShowProModal(true)
                      }
                      setReviewFilter(e.target.checked)
                    }}
                    className="w-4 h-4 rounded border-gray-300 text-black focus:ring-black" 
                  />
                  <span>Activar Escudo Inteligente (Las quejas de 1 o 2 estrellas irán a tu buzón privado)</span>
                  {!isPro && !hasReviewPlate && (
                    <span className="text-[9px] bg-purple-100 text-purple-800 font-extrabold px-1.5 py-0.2 rounded">
                      PRO
                    </span>
                  )}
                </label>
              </div>
            </div>
          )}

          {deviceType === 'generic' && (
            <div>
              <label htmlFor="redirect_url" className="block text-xs font-bold text-gray-700 mb-1">
                URL de Destino Personalizada:
              </label>
              <input 
                type="url" 
                name="redirect_url" 
                id="redirect_url" 
                placeholder="https://tu-pagina-web.com"
                required
                className="block w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm shadow-xs focus:border-black focus:outline-none font-medium" 
              />
            </div>
          )}

          {deviceType === 'vcard' && (
            <input type="hidden" name="redirect_url" value={vcard ? `https://www.omnitag.site/v/${vcard.slug}` : 'https://www.omnitag.site'} />
          )}
          {deviceType === 'menu' && (
            <input type="hidden" name="redirect_url" value={menu ? `https://www.omnitag.site/m/${menu.slug}` : 'https://www.omnitag.site'} />
          )}
          {deviceType === 'loyalty' && (
            <input type="hidden" name="redirect_url" value={loyalty ? `https://www.omnitag.site/l/${loyalty.slug}` : 'https://www.omnitag.site'} />
          )}
          {deviceType === 'wheel' && (
            <input type="hidden" name="redirect_url" value={wheel ? `https://www.omnitag.site/w/${wheel.slug}` : 'https://www.omnitag.site'} />
          )}

          {deviceType === 'wifi' && (
            <div className="p-4 sm:p-5 bg-purple-50/70 border border-purple-200 rounded-2xl space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-purple-950 uppercase tracking-wider flex items-center gap-1.5">
                  <Wifi className="w-4 h-4 text-purple-700" /> Parámetros de la Placa NFC Wi-Fi
                </span>
                <span className="text-[10px] bg-amber-100 text-amber-900 border border-amber-300 font-extrabold px-2.5 py-0.5 rounded-full">
                  NFC: Android • QR: iPhone & Android
                </span>
              </div>

              {/* Advertencia explícita sobre iPhone y tarjetas NFC Wi-Fi */}
              <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-[11px] text-amber-900 leading-relaxed space-y-1">
                  <p className="font-extrabold text-amber-950">
                    ⚠️ Advertencia importante sobre tarjetas NFC y Wi-Fi (iPhone vs. Android):
                  </p>
                  <p>
                    Por restricciones del sistema operativo de Apple (iOS), <b>en iPhone no funcionan las tarjetas NFC para conectarse a Wi-Fi</b>. Por lo tanto, las tarjetas o chips NFC generados para conexiones Wi-Fi <b>solo se leerán en dispositivos Android</b>.
                  </p>
                  <p className="text-amber-950 font-bold">
                    📲 Los usuarios con iPhone usarán el Código QR con su cámara para conectarse. Te recomendamos colocar siempre el Código QR visible en tu acrílico o mesa.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Nombre de la Red (SSID):</label>
                  <input
                    type="text"
                    name="wifi_ssid"
                    required
                    placeholder="Ej. MiLocal_Clientes"
                    className="block w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-xs shadow-xs focus:border-black focus:outline-none font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Contraseña del Wi-Fi:</label>
                  <input
                    type="text"
                    name="wifi_password"
                    placeholder="Contraseña de la red"
                    className="block w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-xs shadow-xs focus:border-black focus:outline-none font-mono font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Nombre Comercial a mostrar:</label>
                  <input
                    type="text"
                    name="wifi_name"
                    defaultValue={vcard?.company_name || menu?.name || 'Nuestro Negocio'}
                    placeholder="Ej. Restaurante Bella Italia"
                    className="block w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-xs shadow-xs focus:border-black focus:outline-none font-medium"
                  />
                </div>

                {menu && (
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Mostrar acceso al Menú Digital:</label>
                    <select
                      name="wifi_menu_slug"
                      defaultValue={menu.slug}
                      className="block w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-xs shadow-xs focus:border-black focus:outline-none font-medium"
                    >
                      <option value="">No mostrar menú</option>
                      <option value={menu.slug}>Vincular al Menú: {menu.name}</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="bg-white/90 p-3 rounded-xl border border-purple-100 text-[11px] text-gray-600 space-y-1">
                <p className="font-bold text-purple-950 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-purple-600" /> ¿Cómo funciona la conexión por NFC?
                </p>
                <p>
                  Al acercar cualquier smartphone a la placa NFC, se abre de inmediato la pantalla de tu comercio con el botón para <b>copiar la contraseña con 1 toque</b>, el código QR en pantalla y acceso directo a tu menú o catálogo.
                </p>
              </div>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button 
              type="submit" 
              className="bg-black text-white px-6 py-3 rounded-xl font-bold text-xs sm:text-sm hover:bg-gray-800 transition shadow-xs cursor-pointer flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Guardar Placa / Enlace</span>
            </button>
          </div>
        </form>
      </div>
      )}

      {/* 3. LISTADO DE PLACAS FÍSICAS ACTIVAS */}
      <div className="space-y-4">
        {toggleSuccessMsg && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-xs font-bold text-emerald-900 flex items-center gap-2 animate-in fade-in shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toggleSuccessMsg}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-bold text-gray-900">
            {accountType === 'review_plate' ? `Tus Placas de Reseñas Google (${devicesList.length})` : `Placas y Puntos de Contacto Registrados (${devicesList.length})`}
          </h2>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowClaimPlateModal(true)}
              className="text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Vincular Nuevo Dispositivo NFC</span>
            </button>
            {accountType !== 'review_plate' && (
              <Link
                href="/dashboard/qr-studio"
                className="text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 px-3 py-2 rounded-xl transition flex items-center gap-1.5"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Ir al Estudio QR para Imprimir</span>
              </Link>
            )}
          </div>
        </div>

        {devicesList.length === 0 ? (
          <div className="p-12 text-center text-gray-500 bg-white rounded-2xl border border-gray-200">
            <Star className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="font-bold text-gray-800">Aún no tienes placas registradas</p>
            <p className="text-xs text-gray-400 mt-1">Crea tu primera placa para Google Reviews o vincula tu vCard arriba.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {devicesList.map((device) => {
              const isGoogle = device.device_type === 'tap_to_rate'
              const isWifi = device.device_type === 'wifi'

              return (
                <div key={device.id} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between hover:border-gray-300 transition space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                          isGoogle ? 'bg-amber-50 text-amber-600 border border-amber-200' :
                          isWifi ? 'bg-purple-50 text-purple-600 border border-purple-200' :
                          'bg-blue-50 text-blue-600 border border-blue-200'
                        }`}>
                          {isGoogle ? <Star className="w-6 h-6 fill-amber-500" /> : 
                           isWifi ? <Wifi className="w-6 h-6 text-purple-600" /> : 
                           <Globe className="w-6 h-6" />}
                        </div>
                        <div>
                          <h4 className="font-extrabold text-gray-900 text-sm">Placa Tag: {device.tag_id}</h4>
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md mt-0.5 bg-gray-100 text-gray-700">
                            {isWifi ? 'Wi-Fi Clientes' : device.device_type.replace('_', ' ')}
                          </span>
                        </div>
                      </div>

                      {isGoogle ? (
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 ${
                          device.review_filter_enabled
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}>
                          {device.review_filter_enabled ? (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Escudo 5★
                            </>
                          ) : (
                            <>
                              <Star className="w-3.5 h-3.5 text-amber-600 fill-amber-500" /> Directo Google
                            </>
                          )}
                        </span>
                      ) : device.review_filter_enabled && (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-50 text-emerald-800 rounded-full border border-emerald-200 flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" /> Escudo 5★
                        </span>
                      )}
                    </div>

                    {/* INTERRUPTOR EN VIVO DEL ESCUDO INTELIGENTE DE RESEÑAS */}
                    {isGoogle && (
                      <div className={`p-3.5 rounded-xl border transition-all ${
                        device.review_filter_enabled 
                          ? 'bg-emerald-50/60 border-emerald-200' 
                          : 'bg-gray-50 border-gray-200'
                      }`}>
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition ${
                              device.review_filter_enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-600'
                            }`}>
                              {togglingDeviceId === device.id ? (
                                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                              ) : device.review_filter_enabled ? (
                                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-gray-900">
                                  {device.review_filter_enabled ? 'Escudo Anti-Quejas' : 'Modo Directo a Google'}
                                </span>
                                <span className={`text-[9px] font-black px-1.5 py-0.2 rounded-sm uppercase tracking-wider ${
                                  device.review_filter_enabled 
                                    ? 'bg-emerald-200/80 text-emerald-900' 
                                    : 'bg-gray-200 text-gray-700'
                                }`}>
                                  {device.review_filter_enabled ? 'ACTIVO' : 'DESACTIVADO'}
                                </span>
                              </div>
                              <p className="text-[11px] text-gray-500 truncate">
                                {device.review_filter_enabled 
                                  ? '3-5★ van a Google • 1-2★ a buzón privado' 
                                  : '100% de clientes van directo a Google Maps'}
                              </p>
                            </div>
                          </div>

                          {/* Switch button */}
                          <button
                            type="button"
                            disabled={togglingDeviceId === device.id}
                            onClick={() => handleToggleFilter(device.id)}
                            aria-label="Cambiar modo de filtro de reseñas"
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden disabled:opacity-50 ${
                              device.review_filter_enabled ? 'bg-emerald-600' : 'bg-gray-300'
                            }`}
                            title={device.review_filter_enabled ? 'Haga clic para desactivar el escudo y enviar directo a Google' : 'Haga clic para activar el escudo anti-quejas'}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                device.review_filter_enabled ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    )}

                    {device.business_name && (
                      <div className="p-2.5 bg-amber-50/70 border border-amber-200/60 rounded-xl space-y-1">
                        <div className="font-extrabold text-xs text-amber-950 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-amber-600" />
                          <span>{device.business_name}</span>
                        </div>
                        {device.business_address && (
                          <p className="text-[11px] text-gray-600 truncate">{device.business_address}</p>
                        )}
                        {device.business_phone && (
                          <p className="text-[10px] text-gray-500 font-mono">Tel: {device.business_phone}</p>
                        )}
                      </div>
                    )}

                    <div className="p-2.5 bg-gray-50 rounded-xl text-xs space-y-1 text-gray-600 border border-gray-100">
                      <p className="text-[11px] truncate"><b>Destino:</b> {device.redirect_url}</p>
                      <p className="font-mono text-[10px] text-gray-400 truncate">Enlace público: /r/{device.tag_id}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                    <a 
                      href={`/r/${device.tag_id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 text-xs font-bold text-gray-700 hover:text-black bg-gray-100 hover:bg-gray-200 rounded-xl transition flex items-center gap-1.5"
                      title="Probar enlace"
                    >
                      <span>{device.review_filter_enabled ? 'Probar Escudo' : 'Probar Directo'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {accountType === 'review_plate' ? (
                        <>
                          <Link
                            href="/dashboard/feedback"
                            className="px-2.5 py-1.5 text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 rounded-xl transition flex items-center gap-1"
                            title="Ver quejas privadas de clientes"
                          >
                            <MessageSquareWarning className="w-3.5 h-3.5" />
                            <span>Quejas Privadas</span>
                          </Link>

                          <Link
                            href="/dashboard/analytics"
                            className="px-2.5 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition flex items-center gap-1"
                            title="Ver estadísticas de escaneos"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                            <span>Métricas</span>
                          </Link>

                          <button
                            type="button"
                            onClick={() => openNfcWriter(device.tag_id ? `https://www.omnitag.site/r/${device.tag_id}` : device.redirect_url, `Placa Tag: ${device.tag_id}`)}
                            className="px-2.5 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition flex items-center gap-1 cursor-pointer"
                            title="Grabar este enlace en un chip NFC físico"
                          >
                            <Radio className="w-3.5 h-3.5" />
                            <span>Grabar NFC</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openNfcWriter(device.tag_id ? `https://www.omnitag.site/r/${device.tag_id}` : device.redirect_url, `Placa Tag: ${device.tag_id}`)}
                            className="px-2.5 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition flex items-center gap-1 cursor-pointer"
                            title="Grabar este enlace en un chip NFC físico"
                          >
                            <Radio className="w-3.5 h-3.5" />
                            <span>Grabar NFC</span>
                          </button>

                          <Link
                            href="/dashboard/qr-studio"
                            className="px-2.5 py-1.5 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-xl transition flex items-center gap-1"
                            title="Diseñar e imprimir QR"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>QR</span>
                          </Link>

                          <form action={deleteDevice}>
                            <input type="hidden" name="device_id" value={device.id} />
                            <button 
                              type="submit" 
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-xl transition cursor-pointer"
                              title="Eliminar placa"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </form>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Modal de Upgrade PRO */}
      <ProFeatureModal
        isOpen={showProModal}
        onClose={() => setShowProModal(false)}
        featureName={proModalFeature.name}
        featureDescription={proModalFeature.desc}
      />

      {/* Modal del Grabador Web NFC */}
      <NfcCardWriterModal
        isOpen={showNfcWriter}
        onClose={() => setShowNfcWriter(false)}
        initialUrl={nfcWriterUrl}
        initialTitle={nfcWriterTitle}
      />

      {/* Modal para Vincular Otra Placa Física */}
      {showClaimPlateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2 text-amber-600 font-extrabold text-sm">
                <Star className="w-5 h-5 fill-amber-500" />
                <span>Vincular Dispositivo NFC / Placa de Reseñas</span>
              </div>
              <button
                type="button"
                onClick={() => setShowClaimPlateModal(false)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Ingresa el <b>Código / Tag ID</b> de tu dispositivo o enlace <span className="font-mono bg-gray-100 px-1 py-0.5 rounded text-gray-800">/r/...</span> para activarlo y vincularlo a tu negocio con 1 año de servicio.
            </p>

            <form action={claimPhysicalPlate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Código / Tag ID de la Placa *
                </label>
                <input
                  type="text"
                  name="tag_id"
                  required
                  placeholder="Ej. REV-1234 o el Tag ID"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm font-mono font-bold uppercase focus:border-amber-500 focus:outline-none"
                />
              </div>

              {devices.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Copiar datos de negocio de:
                  </label>
                  <select
                    name="source_device_id"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:border-amber-500 focus:outline-none"
                  >
                    {devices.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.business_name || `Placa ${d.tag_id}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowClaimPlateModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-black transition shadow-sm cursor-pointer"
                >
                  Vincular Placa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
