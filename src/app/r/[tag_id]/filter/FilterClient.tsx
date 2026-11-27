'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Star, CheckCircle, ShieldCheck, Send, MessageSquareHeart, Settings, Building2 } from 'lucide-react'
import { submitPrivateFeedback, recordPositiveReviewClick } from './actions'
import { ThemeConfig } from '@/lib/themes'
import LanguageSelector from '@/components/LanguageSelector'

export interface ReviewFilterLabels {
  successTitle: string
  successMessage: string
  ownerBadge: string
  ownerDashboard: string
  opinionImportant: string
  feedbackTitle: string
  feedbackSubtitle: string
  privateAlertTitle: string
  privateAlertSubtitle: string
  fieldReason: string
  placeholderReason: string
  fieldName: string
  placeholderName: string
  fieldPhone: string
  placeholderPhone: string
  btnSending: string
  btnSend: string
  privacyDisclaimer: string
  privacyLink: string
}

const DEFAULT_ES_REVIEW_LABELS: ReviewFilterLabels = {
  successTitle: '¡Gracias por tu comentario!',
  successMessage: 'Hemos enviado tu mensaje directamente a la gerencia para mejorar nuestro servicio.',
  ownerBadge: 'Modo Propietario',
  ownerDashboard: 'Configurar Placa',
  opinionImportant: 'Tu opinión es muy importante',
  feedbackTitle: '¿Cómo fue tu experiencia hoy?',
  feedbackSubtitle: 'Toca una estrella para calificarnos',
  privateAlertTitle: 'Lamentamos que no haya sido perfecto',
  privateAlertSubtitle: 'Cuéntanos qué pasó para solucionarlo de inmediato con gerencia.',
  fieldReason: '¿En qué podemos mejorar? *',
  placeholderReason: 'Escribe aquí tus comentarios o sugerencias...',
  fieldName: 'Tu Nombre (Opcional)',
  placeholderName: 'Ej. María López',
  fieldPhone: 'WhatsApp / Teléfono (Opcional)',
  placeholderPhone: 'Para darte seguimiento',
  btnSending: 'Enviando...',
  btnSend: 'Enviar Comentario a Gerencia',
  privacyDisclaimer: 'Tus datos se envían de forma privada conforme a nuestra',
  privacyLink: 'Política de Privacidad',
}

export default function FilterClient({
  deviceId,
  redirectUrl,
  theme,
  businessName,
  isOwner = false,
  labels,
}: {
  deviceId: string
  redirectUrl: string
  theme?: ThemeConfig
  businessName?: string | null
  isOwner?: boolean
  labels?: ReviewFilterLabels
}) {
  const r = labels || DEFAULT_ES_REVIEW_LABELS
  const [rating, setRating] = useState<number>(0)
  const [hoveredRating, setHoveredRating] = useState<number>(0)
  const [showForm, setShowForm] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  const cardRadiusClass =
    theme?.border_style === 'square'
      ? 'rounded-none'
      : theme?.border_style === 'pill'
      ? 'rounded-3xl'
      : 'rounded-3xl'

  const btnRadiusClass =
    theme?.border_style === 'square'
      ? 'rounded-none'
      : theme?.border_style === 'pill'
      ? 'rounded-full'
      : 'rounded-xl'

  const primaryColor = theme?.primary_color || '#0F172A'
  const isDark = theme?.is_dark || false
  const cardBg = theme?.card_bg || '#FFFFFF'
  const textColor = theme?.text_color || '#0F172A'
  const inputBg = isDark ? '#1E293B' : '#FFFFFF'
  const inputTextColor = isDark ? '#F8FAFC' : '#0F172A'
  const inputBorder = isDark ? '#334155' : '#E2E8F0'

  const handleRating = (value: number) => {
    setRating(value)

    // Si la calificación es de 3 a 5 estrellas, navegar de inmediato a Google Maps sin bloquear al cliente
    if (value >= 3) {
      setShowForm(false)
      const safeUrl =
        redirectUrl.startsWith('http://') || redirectUrl.startsWith('https://')
          ? redirectUrl
          : `https://${redirectUrl}`

      void recordPositiveReviewClick(deviceId, value).catch(() => {})
      window.location.assign(safeUrl)
    } else {
      setShowForm(true)
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    formData.append('device_id', deviceId)
    formData.append('rating', rating.toString())

    await submitPrivateFeedback(formData)

    setLoading(false)
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div
        className={`text-center p-8 shadow-2xl max-w-sm w-full animate-in fade-in zoom-in border border-black/5 ${cardRadiusClass}`}
        style={{ backgroundColor: cardBg, color: textColor }}
      >
        <div className="flex justify-end mb-2">
          <LanguageSelector variant="pill" />
        </div>
        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-emerald-600" />
        </div>
        <h2 className="text-xl font-extrabold mb-2">{r.successTitle}</h2>
        <p className="opacity-75 text-xs sm:text-sm leading-relaxed">{r.successMessage}</p>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md mx-4 space-y-3">
      {/* Selector de Idioma Flotante */}
      <div className="flex justify-end">
        <LanguageSelector variant="pill" />
      </div>

      {/* Botón de acceso rápido para el dueño si tiene sesión iniciada */}
      {isOwner && (
        <div className="bg-black/90 text-white backdrop-blur-md px-4 py-2.5 rounded-2xl flex items-center justify-between text-xs shadow-lg border border-white/10 animate-in fade-in">
          <div className="flex items-center gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{r.ownerBadge}</span>
          </div>
          <Link
            href="/dashboard/devices"
            className="font-extrabold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>{r.ownerDashboard}</span>
          </Link>
        </div>
      )}

      <div
        className={`p-6 sm:p-8 shadow-2xl w-full border border-black/5 transition-all ${cardRadiusClass}`}
        style={{ backgroundColor: cardBg, color: textColor }}
      >
        <div className="text-center mb-6">
          {businessName ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold mb-3">
              <Building2 className="w-3.5 h-3.5 text-amber-700" />
              <span>{businessName}</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold mb-3">
              <ShieldCheck className="w-3.5 h-3.5" /> {r.opinionImportant}
            </div>
          )}
          <h1 className="text-xl sm:text-2xl font-extrabold mb-1.5" style={{ color: textColor }}>
            {r.feedbackTitle}
          </h1>
          <p className="text-xs sm:text-sm opacity-70">{r.feedbackSubtitle}</p>
        </div>

        {/* Selector de Estrellas */}
        <div className="flex justify-center gap-1.5 mb-6">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onMouseEnter={() => setHoveredRating(star)}
              onMouseLeave={() => setHoveredRating(0)}
              onClick={() => handleRating(star)}
              className="transition-transform hover:scale-125 p-1 cursor-pointer focus:outline-none"
            >
              <Star
                className={`w-9 h-9 sm:w-11 sm:h-11 transition-colors ${
                  (hoveredRating || rating) >= star
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-gray-300'
                }`}
              />
            </button>
          ))}
        </div>

        {/* Formulario de Quejas y Sugerencias Privado */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="animate-in fade-in slide-in-from-bottom-3 space-y-4 pt-2 border-t border-black/5"
          >
            <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 text-xs">
              <p className="font-bold text-amber-900 flex items-center gap-1.5">
                <MessageSquareHeart className="w-4 h-4 text-amber-700" />
                {r.privateAlertTitle}
              </p>
              <p className="opacity-80 mt-0.5 text-[11px]">{r.privateAlertSubtitle}</p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider opacity-80 mb-1">
                {r.fieldReason}
              </label>
              <textarea
                name="message"
                required
                rows={3}
                placeholder={r.placeholderReason}
                className="w-full rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-black resize-none font-medium"
                style={{
                  backgroundColor: inputBg,
                  color: inputTextColor,
                  borderColor: inputBorder,
                }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-80 mb-1">
                  {r.fieldName}
                </label>
                <input
                  type="text"
                  name="customer_name"
                  placeholder={r.placeholderName}
                  className="w-full rounded-xl border px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-black font-medium"
                  style={{
                    backgroundColor: inputBg,
                    color: inputTextColor,
                    borderColor: inputBorder,
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-80 mb-1">
                  {r.fieldPhone}
                </label>
                <input
                  type="tel"
                  name="customer_phone"
                  placeholder={r.placeholderPhone}
                  className="w-full rounded-xl border px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-black font-medium"
                  style={{
                    backgroundColor: inputBg,
                    color: inputTextColor,
                    borderColor: inputBorder,
                  }}
                />
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={loading}
                style={{ backgroundColor: primaryColor }}
                className={`w-full text-white font-bold py-3 text-xs sm:text-sm hover:opacity-90 transition-all disabled:opacity-50 shadow-md cursor-pointer flex items-center justify-center gap-2 ${btnRadiusClass}`}
              >
                <Send className="w-4 h-4" />
                <span>{loading ? r.btnSending : r.btnSend}</span>
              </button>
            </div>

            <p className="text-[10px] text-center opacity-60 leading-tight">
              {r.privacyDisclaimer}{' '}
              <a
                href="/privacidad"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-bold hover:opacity-100"
              >
                {r.privacyLink}
              </a>
              .
            </p>
          </form>
        )}
      </div>
    </div>
  )
}
