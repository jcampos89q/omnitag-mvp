export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { recordPageViewScan } from '@/lib/analytics'
import {
  getCachedDeviceByTag,
  getCachedVCardBundle,
  hasSupabaseAuthCookie,
} from '@/lib/publicDataCache'
import { resolveTheme } from '@/lib/themes'
import { getSelfHostedThemeFontClassName } from '@/lib/themeFonts'
import { getServerDictionary } from '@/lib/i18n/server'
import FilterClient from './filter/FilterClient'
import PublicVCardView from '@/components/public/PublicVCardView'

function extractRelSlug(rel?: { slug?: string } | { slug?: string }[] | null): string | null {
  if (!rel) return null
  if (Array.isArray(rel)) return rel[0]?.slug || null
  return rel.slug || null
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tag_id: string }>
}): Promise<Metadata> {
  const rawTagId = (await params).tag_id
  const cleanTagId = decodeURIComponent(rawTagId || '').trim()
  const device = await getCachedDeviceByTag(cleanTagId)

  if (device?.business_name) {
    return {
      title: `${device.business_name} | Califica tu Experiencia`,
    }
  }

  return {
    title: 'Experiencia del Cliente | OmniTag',
  }
}

export default async function SmartTagEntryPage({
  params,
}: {
  params: Promise<{ tag_id: string }>
}) {
  const rawTagId = (await params).tag_id
  const cleanTagId = decodeURIComponent(rawTagId || '').trim()

  // 1. Consulta ultrarrápida desde caché L1 / Next Data Cache
  const device = await getCachedDeviceByTag(cleanTagId)

  if (!device || !device.redirect_url || !device.user_id || device.is_active === false) {
    redirect(`/r/${encodeURIComponent(cleanTagId)}/activate`)
  }

  // 2. Registro de escaneo 100% asíncrono vía after() (0ms bloqueantes)
  recordPageViewScan({
    deviceId: device.id,
    targetUserId: device.user_id,
    sourceType: 'nfc_device',
  })

  // 3. Si es placa de reseñas con filtro inteligente -> Renderizar DIRECTAMENTE sin redirección 307
  if (device.device_type === 'tap_to_rate' && device.review_filter_enabled) {
    const [{ dict }, cookieStore] = await Promise.all([getServerDictionary(), cookies()])

    let isOwner = false
    if (hasSupabaseAuthCookie(cookieStore.getAll())) {
      try {
        const supabase = await createClient()
        const { data } = await supabase.auth.getUser()
        isOwner = Boolean(data?.user && data.user.id === device.user_id)
      } catch {
        isOwner = false
      }
    }

    const theme = resolveTheme(device.theme)
    const themeFontClass = getSelfHostedThemeFontClassName(theme.font_family)

    return (
      <div
        className={`min-h-screen flex items-center justify-center p-4 transition-colors duration-300 ${themeFontClass}`}
        style={{
          backgroundColor: theme.bg_color,
        }}
      >
        <FilterClient
          deviceId={device.id}
          redirectUrl={device.redirect_url}
          theme={theme}
          businessName={device.business_name}
          isOwner={isOwner}
          labels={dict.publicReview}
        />
      </div>
    )
  }

  // 4. Si apunta a una vCard -> Renderizar DIRECTAMENTE sin redirección 307
  if (device.device_type === 'vcard') {
    const vcardSlug = extractRelSlug(device.vcards)
    if (vcardSlug) {
      const bundle = await getCachedVCardBundle(vcardSlug)
      if (bundle) {
        return <PublicVCardView bundle={bundle} canonicalPath={`/v/${vcardSlug}`} />
      }
      redirect(`/v/${vcardSlug}`)
    }
  }

  // 5. Si apunta a programa de fidelización
  if (device.device_type === 'loyalty') {
    const loyaltySlug = extractRelSlug(device.loyalty_programs)
    if (loyaltySlug) {
      redirect(`/l/${loyaltySlug}`)
    }
  }

  // 6. Redirección directa inmediata (ej. Google Maps sin filtro, Wi-Fi o enlace personalizado)
  const safeUrl =
    device.redirect_url.startsWith('http://') || device.redirect_url.startsWith('https://')
      ? device.redirect_url
      : `https://${device.redirect_url}`

  redirect(safeUrl)
}
