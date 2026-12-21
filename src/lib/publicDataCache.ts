import { cache } from 'react'
import { unstable_cache, revalidateTag } from 'next/cache'
import { getPublicClient } from '@/lib/supabase/admin'
import { getPublicBrandForOwner } from '@/lib/whitelabel'

const L1_TTL_MS = 20_000

type CacheItem<T> = {
  expiresAt: number
  value: T
}

function getL1Store<T>(key: string): Map<string, CacheItem<T>> {
  const g = globalThis as Record<string, unknown>
  if (!g[key]) {
    g[key] = new Map<string, CacheItem<T>>()
  }
  return g[key] as Map<string, CacheItem<T>>
}

export function hasSupabaseAuthCookie(cookiesList: { name: string }[]): boolean {
  return cookiesList.some((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token'))
}

export interface VCardPublicBundle {
  vcard: any
  activeMenu: { id: string; slug: string; name: string; business_type?: string } | null
  activeAppointment: { id: string; slug: string; name: string; category?: string } | null
  activeLoyalty: { id: string; slug: string; title?: string; name?: string; reward_text?: string } | null
  activeDevice: { id: string; tag_id: string } | null
  publicBrand: { brandName: string; partnerId: string | null; isWhiteLabel: boolean }
}

async function fetchVCardBundleUncached(slug: string): Promise<VCardPublicBundle | null> {
  const supabase = getPublicClient()
  const { data: vcard } = await supabase
    .from('vcards')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()

  if (!vcard) return null

  const ownerId = vcard.user_id as string
  const businessInfo = vcard.business_info || {}

  const [
    { data: activeMenu },
    { data: activeAppointment },
    { data: activeLoyalty },
    { data: activeDevice },
    publicBrand,
  ] = await Promise.all([
    businessInfo.show_menu !== false
      ? supabase
          .from('menus')
          .select('id, slug, name, business_type')
          .eq('user_id', ownerId)
          .eq('is_active', true)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    businessInfo.show_appointments !== false
      ? supabase
          .from('appointment_businesses')
          .select('id, slug, name, category')
          .eq('user_id', ownerId)
          .eq('is_active', true)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    businessInfo.show_loyalty !== false
      ? supabase
          .from('loyalty_programs')
          .select('id, slug, title, reward_text')
          .eq('user_id', ownerId)
          .eq('is_active', true)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    businessInfo.show_reviews !== false
      ? supabase
          .from('devices')
          .select('id, tag_id')
          .eq('user_id', ownerId)
          .eq('device_type', 'tap_to_rate')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    getPublicBrandForOwner(ownerId),
  ])

  return {
    vcard,
    activeMenu: activeMenu || null,
    activeAppointment: activeAppointment || null,
    activeLoyalty: activeLoyalty || null,
    activeDevice: activeDevice || null,
    publicBrand,
  }
}

const fetchVCardBundleNextCached = unstable_cache(
  async (slug: string) => fetchVCardBundleUncached(slug),
  ['omnitag-public-vcard-bundle-v1'],
  { revalidate: 60, tags: ['public-vcards'] }
)

export const getCachedVCardBundle = cache(async (slug: string): Promise<VCardPublicBundle | null> => {
  const cleanSlug = decodeURIComponent(slug || '').trim()
  if (!cleanSlug) return null

  const store = getL1Store<VCardPublicBundle>('__omnitagVCardL1')
  const now = Date.now()
  const hit = store.get(cleanSlug)
  if (hit && hit.expiresAt > now) {
    return hit.value
  }

  const bundle = await fetchVCardBundleNextCached(cleanSlug)
  if (bundle) {
    store.set(cleanSlug, { expiresAt: now + L1_TTL_MS, value: bundle })
  }
  return bundle
})

export interface NfcCardResolution {
  card: any | null
  activeVCardSlug: string | null
  activeVCardId: string | null
}

async function fetchNfcCardUncached(cleanToken: string): Promise<NfcCardResolution> {
  const supabase = getPublicClient()
  const { data: card } = await supabase
    .from('nfc_cards')
    .select('*, nfc_batches(batch_name, batch_type)')
    .eq('card_token', cleanToken)
    .maybeSingle()

  if (!card) {
    return { card: null, activeVCardSlug: null, activeVCardId: null }
  }

  if (card.status === 'active' && card.claimed_by_user_id) {
    const { data: vcard } = await supabase
      .from('vcards')
      .select('slug, id')
      .eq('user_id', card.claimed_by_user_id)
      .eq('is_active', true)
      .maybeSingle()

    return {
      card,
      activeVCardSlug: vcard?.slug || null,
      activeVCardId: vcard?.id || null,
    }
  }

  return { card, activeVCardSlug: null, activeVCardId: null }
}

const fetchActiveNfcCardNextCached = unstable_cache(
  async (cleanToken: string) => fetchNfcCardUncached(cleanToken),
  ['omnitag-nfc-card-resolution-v1'],
  { revalidate: 45, tags: ['nfc-cards', 'public-vcards'] }
)

export const getCachedNfcCardResolution = cache(async (rawToken: string): Promise<NfcCardResolution> => {
  const cleanToken = decodeURIComponent(rawToken || '').trim()
  if (!cleanToken) return { card: null, activeVCardSlug: null, activeVCardId: null }

  const store = getL1Store<NfcCardResolution>('__omnitagNfcCardL1')
  const now = Date.now()
  const hit = store.get(cleanToken)
  if (hit && hit.expiresAt > now) {
    return hit.value
  }

  const result = await fetchActiveNfcCardNextCached(cleanToken)
  // Solo guardar en caché L1 tarjetas activas con vCard configurada; tarjetas sin reclamar permanecen frescas al instante
  if (result.card?.status === 'active' && result.activeVCardSlug) {
    store.set(cleanToken, { expiresAt: now + L1_TTL_MS, value: result })
  }
  return result
})

export interface PublicDeviceRecord {
  id: string
  user_id: string | null
  tag_id: string
  device_type: string
  redirect_url: string | null
  review_filter_enabled: boolean | null
  is_active: boolean | null
  vcard_id: string | null
  loyalty_program_id: string | null
  theme: any
  business_name: string | null
  vcards?: { slug?: string } | { slug?: string }[] | null
  loyalty_programs?: { slug?: string } | { slug?: string }[] | null
}

async function fetchDeviceByTagUncached(cleanTagId: string): Promise<PublicDeviceRecord | null> {
  const supabase = getPublicClient()
  const encoded = encodeURIComponent(cleanTagId)
  const selectCols =
    'id, user_id, tag_id, device_type, redirect_url, review_filter_enabled, is_active, vcard_id, loyalty_program_id, theme, business_name, vcards(slug), loyalty_programs(slug)'

  const query =
    encoded === cleanTagId
      ? supabase.from('devices').select(selectCols).eq('tag_id', cleanTagId).maybeSingle()
      : supabase.from('devices').select(selectCols).in('tag_id', [cleanTagId, encoded]).limit(1).maybeSingle()

  const { data } = await query
  return (data as PublicDeviceRecord | null) || null
}

const fetchDeviceByTagNextCached = unstable_cache(
  async (cleanTagId: string) => fetchDeviceByTagUncached(cleanTagId),
  ['omnitag-public-device-tag-v1'],
  { revalidate: 45, tags: ['public-devices', 'public-vcards'] }
)

export const getCachedDeviceByTag = cache(async (rawTagId: string): Promise<PublicDeviceRecord | null> => {
  const cleanTagId = decodeURIComponent(rawTagId || '').trim()
  if (!cleanTagId) return null

  const store = getL1Store<PublicDeviceRecord>('__omnitagDeviceL1')
  const now = Date.now()
  const hit = store.get(cleanTagId)
  if (hit && hit.expiresAt > now) {
    return hit.value
  }

  const device = await fetchDeviceByTagNextCached(cleanTagId)
  if (device && device.is_active && device.user_id && device.redirect_url) {
    store.set(cleanTagId, { expiresAt: now + L1_TTL_MS, value: device })
  }
  return device
})

/**
 * Invalida de inmediato todas las cachés públicas de vCards, placas y tarjetas NFC tras cualquier edición.
 */
export function invalidatePublicScanCaches() {
  getL1Store('__omnitagVCardL1').clear()
  getL1Store('__omnitagNfcCardL1').clear()
  getL1Store('__omnitagDeviceL1').clear()
  getL1Store('__omnitagUserPlanL1').clear()
  try {
    revalidateTag('public-vcards', { expire: 0 })
    revalidateTag('nfc-cards', { expire: 0 })
    revalidateTag('public-devices', { expire: 0 })
    revalidateTag('user-plan', { expire: 0 })
  } catch {
    // Ignorar fuera de Server Actions / Route Handlers
  }
}
