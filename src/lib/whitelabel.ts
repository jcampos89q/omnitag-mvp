import { cache } from 'react'
import { unstable_cache, revalidateTag } from 'next/cache'
import { getAdminClient } from '@/lib/supabase/admin'

export interface WhiteLabelBrandConfig {
  brand_name: string
  logo_url?: string
  primary_color?: 'indigo' | 'violet' | 'emerald' | 'amber' | 'rose' | 'blue'
  website_url?: string
  support_whatsapp?: string
  support_email?: string
  checkout_monthly_url?: string
  checkout_yearly_url?: string
  price_monthly?: string
  price_yearly?: string
  bank_name?: string
  bank_account_number?: string
  bank_account_holder?: string
  bank_account_id_doc?: string
  hide_omnitag_branding?: boolean
  custom_domain?: string
}

export interface ResellerStatus {
  isReseller: boolean
  resellerQuota: number
  resellerExpiresAt: string | null
  isResellerActive: boolean
  brandConfig: WhiteLabelBrandConfig
  parentResellerId: string | null
}

export const DEFAULT_OMNITAG_BRAND: WhiteLabelBrandConfig = {
  brand_name: 'OmniTag',
  logo_url: '/logo-light.png',
  primary_color: 'indigo',
  website_url: '/',
  hide_omnitag_branding: false,
}

type PublicBrandResult = {
  brandName: string
  partnerId: string | null
  isWhiteLabel: boolean
}

const BRAND_MEM_TTL_MS = 120_000

function getBrandMemMap(): Map<string, { expiresAt: number; value: PublicBrandResult }> {
  const g = globalThis as Record<string, unknown>
  if (!g.__omnitagPublicBrandCache) {
    g.__omnitagPublicBrandCache = new Map<string, { expiresAt: number; value: PublicBrandResult }>()
  }
  return g.__omnitagPublicBrandCache as Map<string, { expiresAt: number; value: PublicBrandResult }>
}

type UserWhiteLabelResult = {
  activeBrand: WhiteLabelBrandConfig
  isWhiteLabeledClient: boolean
  isReseller: boolean
  isResellerActive: boolean
  resellerQuota: number
  resellerExpiresAt: string | null
  ownBrandConfig: WhiteLabelBrandConfig
  parentResellerId: string | null
}

const USER_WL_L1_TTL_MS = 45_000

function getUserWlMemMap(): Map<string, { expiresAt: number; value: UserWhiteLabelResult }> {
  const g = globalThis as Record<string, unknown>
  if (!g.__omnitagUserWhiteLabelL1) {
    g.__omnitagUserWhiteLabelL1 = new Map<string, { expiresAt: number; value: UserWhiteLabelResult }>()
  }
  return g.__omnitagUserWhiteLabelL1 as Map<string, { expiresAt: number; value: UserWhiteLabelResult }>
}

export function invalidatePublicBrandCache(ownerId?: string) {
  const mem = getBrandMemMap()
  const userWlMem = getUserWlMemMap()
  const g = globalThis as Record<string, unknown>
  g.__omnitagResellerUsersL1 = undefined
  if (g.__omnitagUserPlanL1 instanceof Map) {
    if (ownerId) g.__omnitagUserPlanL1.delete(ownerId)
    else g.__omnitagUserPlanL1.clear()
  }
  if (ownerId) {
    mem.delete(ownerId)
    userWlMem.delete(`${ownerId}:true`)
    userWlMem.delete(`${ownerId}:false`)
  } else {
    mem.clear()
    userWlMem.clear()
  }
  try {
    revalidateTag('public-brand', { expire: 0 })
    revalidateTag('user-plan', { expire: 0 })
    revalidateTag('reseller-directory', { expire: 0 })
    if (ownerId) {
      revalidateTag(`public-brand:${ownerId}`, { expire: 0 })
      revalidateTag(`user-plan:${ownerId}`, { expire: 0 })
    }
  } catch {
    // Ignorar fuera de contexto de Server Action / Route Handler
  }
}

async function buildUserWhiteLabelFromMeta(
  meta: Record<string, any>,
  isAdmin: boolean
): Promise<UserWhiteLabelResult> {
  const isReseller = Boolean(isAdmin || meta.is_reseller)
  const resellerQuota = Number(meta.reseller_quota || (isReseller ? 25 : 0))
  const resellerExpiresAt = (meta.reseller_expires_at as string) || null
  const now = new Date()
  const isResellerActive = Boolean(
    isReseller && (!resellerExpiresAt || new Date(resellerExpiresAt) > now)
  )

  const ownBrandConfig: WhiteLabelBrandConfig = {
    ...DEFAULT_OMNITAG_BRAND,
    ...(meta.white_label_config || {}),
  }

  const parentResellerId = (meta.parent_reseller_id as string) || null

  // 1. Sub-cliente de Distribuidor: reutilizar getPartnerBrandById (Data Cache de 300s) en vez de admin.getUserById en frío
  if (parentResellerId && !isAdmin) {
    const cachedParentBrand = await getPartnerBrandById(parentResellerId)
    const inheritedBrand: WhiteLabelBrandConfig = {
      ...DEFAULT_OMNITAG_BRAND,
      ...(cachedParentBrand || {}),
      brand_name: cachedParentBrand?.brand_name || 'Agencia Partner',
      hide_omnitag_branding: true,
    }
    return {
      activeBrand: inheritedBrand,
      isWhiteLabeledClient: true,
      isReseller: false,
      isResellerActive: false,
      resellerQuota: 0,
      resellerExpiresAt: null,
      ownBrandConfig: inheritedBrand,
      parentResellerId,
    }
  }

  // 2. Distribuidor con su propia marca configurada
  if (
    isReseller &&
    !isAdmin &&
    ownBrandConfig.brand_name &&
    ownBrandConfig.brand_name !== 'OmniTag'
  ) {
    return {
      activeBrand: {
        ...ownBrandConfig,
        hide_omnitag_branding: true,
      },
      isWhiteLabeledClient: true,
      isReseller,
      isResellerActive,
      resellerQuota,
      resellerExpiresAt,
      ownBrandConfig,
      parentResellerId,
    }
  }

  // 3. Super Admin o cliente directo de OmniTag
  return {
    activeBrand: DEFAULT_OMNITAG_BRAND,
    isWhiteLabeledClient: false,
    isReseller,
    isResellerActive,
    resellerQuota,
    resellerExpiresAt,
    ownBrandConfig,
    parentResellerId,
  }
}

async function computeUserWhiteLabelUncached(
  userId?: string | null,
  isAdmin = false
): Promise<UserWhiteLabelResult> {
  const defaultResult = {
    activeBrand: DEFAULT_OMNITAG_BRAND,
    isWhiteLabeledClient: false,
    isReseller: isAdmin,
    isResellerActive: isAdmin,
    resellerQuota: isAdmin ? 9999 : 0,
    resellerExpiresAt: null,
    ownBrandConfig: DEFAULT_OMNITAG_BRAND,
    parentResellerId: null,
  }

  if (!userId) return defaultResult

  try {
    const adminClient = getAdminClient()
    const { data: authData } = await adminClient.auth.admin.getUserById(userId)
    const meta = authData?.user?.user_metadata || {}
    return await buildUserWhiteLabelFromMeta(meta, isAdmin)
  } catch {
    return defaultResult
  }
}

const fetchUserWhiteLabelNextCached = unstable_cache(
  async (userId: string, isAdmin: boolean) => computeUserWhiteLabelUncached(userId, isAdmin),
  ['omnitag-user-wl-v2'],
  { revalidate: 60, tags: ['public-brand'] }
)

const resolveUserWhiteLabelPerRequest = cache(
  async (
    userId: string,
    isAdmin: boolean,
    knownMetaJson?: string
  ): Promise<UserWhiteLabelResult> => {
    const key = `${userId}:${isAdmin}`
    const store = getUserWlMemMap()
    const now = Date.now()
    const hit = store.get(key)
    if (hit && hit.expiresAt > now) {
      return hit.value
    }

    // Fast-path 0ms: si ya tenemos user_metadata de supabase.auth.getUser(), evitamos llamar a admin.getUserById()
    const resolved = knownMetaJson
      ? await buildUserWhiteLabelFromMeta(JSON.parse(knownMetaJson), isAdmin)
      : await fetchUserWhiteLabelNextCached(userId, isAdmin)

    store.set(key, { expiresAt: now + USER_WL_L1_TTL_MS, value: resolved })
    return resolved
  }
)

export async function resolveUserWhiteLabel(
  userId?: string | null,
  isAdmin = false,
  knownUserMetadata?: Record<string, any> | null
): Promise<UserWhiteLabelResult> {
  if (!userId) return computeUserWhiteLabelUncached(undefined, isAdmin)
  const metaJson = knownUserMetadata ? JSON.stringify(knownUserMetadata) : undefined
  return resolveUserWhiteLabelPerRequest(userId, isAdmin, metaJson)
}

async function fetchPublicBrandUncached(ownerId: string): Promise<PublicBrandResult> {
  const fallback: PublicBrandResult = { brandName: 'OmniTag', partnerId: null, isWhiteLabel: false }
  try {
    const adminClient = getAdminClient()
    const { data: ownerAuth } = await adminClient.auth.admin.getUserById(ownerId)
    const meta = ownerAuth?.user?.user_metadata || {}
    const customPublicBrand = typeof meta.custom_public_brand === 'string' ? meta.custom_public_brand.trim() : ''

    if (meta.parent_reseller_id) {
      const { data: parentAuth } = await adminClient.auth.admin.getUserById(meta.parent_reseller_id)
      const pMeta = parentAuth?.user?.user_metadata || {}
      return {
        brandName: customPublicBrand || pMeta.white_label_config?.brand_name || 'Agencia Partner',
        partnerId: meta.parent_reseller_id as string,
        isWhiteLabel: true,
      }
    }
    if (customPublicBrand) {
      return { brandName: customPublicBrand, partnerId: null, isWhiteLabel: true }
    }
    const ownBrand = meta.white_label_config?.brand_name
    if (meta.is_reseller && ownBrand && ownBrand !== 'OmniTag') {
      return { brandName: ownBrand, partnerId: ownerId, isWhiteLabel: true }
    }
    return fallback
  } catch {
    return fallback
  }
}

const fetchPublicBrandNextCached = unstable_cache(
  async (ownerId: string) => fetchPublicBrandUncached(ownerId),
  ['omnitag-public-brand-v1'],
  { revalidate: 300, tags: ['public-brand'] }
)

/**
 * Marca pública que debe mostrarse en las páginas públicas (vCard, menú, citas, lealtad) de un negocio.
 * Con deduplicación por request (React cache), caché en memoria L1 (120s) y Data Cache de Next.js (300s).
 */
export const getPublicBrandForOwner = cache(async (ownerId?: string | null): Promise<PublicBrandResult> => {
  const fallback: PublicBrandResult = { brandName: 'OmniTag', partnerId: null, isWhiteLabel: false }
  if (!ownerId) return fallback

  const mem = getBrandMemMap()
  const now = Date.now()
  const hit = mem.get(ownerId)
  if (hit && hit.expiresAt > now) {
    return hit.value
  }

  const resolved = await fetchPublicBrandNextCached(ownerId)
  mem.set(ownerId, { expiresAt: now + BRAND_MEM_TTL_MS, value: resolved })
  return resolved
})

const fetchPartnerBrandNextCached = unstable_cache(
  async (partnerId: string): Promise<WhiteLabelBrandConfig | null> => {
    try {
      const adminClient = getAdminClient()
      const { data: authData } = await adminClient.auth.admin.getUserById(partnerId)
      const meta = authData?.user?.user_metadata || {}
      if (!meta.is_reseller) return null

      const cfg = meta.white_label_config as WhiteLabelBrandConfig | undefined
      return {
        ...DEFAULT_OMNITAG_BRAND,
        ...(cfg || {}),
        brand_name: cfg?.brand_name || authData?.user?.user_metadata?.full_name || 'Partner Autorizado',
        hide_omnitag_branding: true,
      }
    } catch {
      return null
    }
  },
  ['omnitag-partner-brand-v1'],
  { revalidate: 300, tags: ['public-brand'] }
)

/**
 * Obtiene la configuración de marca pública de un Distribuidor por su ID (para /register?partner=ID y RootLayout)
 */
export const getPartnerBrandById = cache(async (partnerId?: string | null): Promise<WhiteLabelBrandConfig | null> => {
  if (!partnerId) return null
  return fetchPartnerBrandNextCached(partnerId)
})

/**
 * Normaliza un dominio o URL ingresado por la agencia o recibido en el header Host.
 * Ej: "https://www.App.MiAgencia.com/" -> "app.miagencia.com"
 */
export function normalizeDomain(raw?: string | null): string {
  if (!raw) return ''
  let clean = raw.trim().toLowerCase()
  clean = clean.replace(/^https?:\/\//, '')
  clean = clean.split('/')[0].split('?')[0].split('#')[0]
  clean = clean.split(':')[0] // quitar puerto (:3000)
  clean = clean.replace(/^www\./, '')
  return clean.trim()
}

export const AGENCY_PORTAL_HOST = 'app.omnitag.site'
export const AGENCY_PORTAL_BASE_URL = `https://${AGENCY_PORTAL_HOST}`
export const AGENCIES_SALES_HOST = 'agencias.omnitag.site'
export const CANONICAL_PLATFORM_ORIGIN = 'https://www.omnitag.site'

/**
 * Normaliza una URL que se va a grabar en un chip NFC o código QR para evitar saltos 308 (ej. omnitag.site -> www.omnitag.site).
 */
export function normalizeCanonicalNfcUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim()
  if (!trimmed) return trimmed
  return trimmed.replace(/^https?:\/\/omnitag\.site(?=\/|$)/i, CANONICAL_PLATFORM_ORIGIN)
}

export function isAgencyPortalHost(rawHost?: string | null): boolean {
  return normalizeDomain(rawHost) === AGENCY_PORTAL_HOST
}

export function isAgenciesSalesHost(rawHost?: string | null): boolean {
  return normalizeDomain(rawHost) === AGENCIES_SALES_HOST
}

export function isMainPlatformHost(rawHost?: string | null): boolean {
  const host = normalizeDomain(rawHost)
  if (!host) return true
  if (
    host === 'omnitag.site' ||
    host === AGENCY_PORTAL_HOST ||
    host === AGENCIES_SALES_HOST ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.vercel.app')
  ) {
    return true
  }
  return false
}

export function isValidCustomDomain(raw?: string | null): boolean {
  const host = normalizeDomain(raw)
  if (!host || isMainPlatformHost(host)) return false
  return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(host)
}

type DomainCacheEntry = {
  expiresAt: number
  map: Map<string, { partnerId: string; brandName: string }>
}

const DOMAIN_CACHE_TTL_MS = 60_000

export function invalidateDomainCache() {
  ;(globalThis as Record<string, unknown>).__omnitagDomainCache = undefined
  invalidatePublicBrandCache()
}

/**
 * Resuelve qué Agencia es dueña de un dominio personalizado (ej. app.miagencia.com).
 * - Si el host es de la plataforma principal (omnitag.site / localhost / *.vercel.app), retorna null al instante sin consultar Supabase.
 * - Utiliza caché en memoria de 60s por instancia para evitar saturar la API de Auth ante tráfico alto.
 */
export async function resolvePartnerByDomain(
  rawHost?: string | null
): Promise<{ partnerId: string; brandName: string } | null> {
  const cleanHost = normalizeDomain(rawHost)
  if (!cleanHost || isMainPlatformHost(cleanHost)) return null

  const g = globalThis as Record<string, unknown>
  const cached = g.__omnitagDomainCache as DomainCacheEntry | undefined
  const now = Date.now()

  if (cached && cached.expiresAt > now) {
    return cached.map.get(cleanHost) || null
  }

  try {
    const adminClient = getAdminClient()
    const map = new Map<string, { partnerId: string; brandName: string }>()
    let page = 1
    const perPage = 1000

    // Paginar hasta 5 páginas (5,000 usuarios) por seguridad
    while (page <= 5) {
      const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage })
      if (error || !data?.users?.length) break

      for (const u of data.users) {
        const meta = u.user_metadata || {}
        if (!meta.is_reseller) continue
        const expiresAt = meta.reseller_expires_at as string | undefined
        if (expiresAt && new Date(expiresAt) <= new Date()) continue

        const domain = normalizeDomain(meta.white_label_config?.custom_domain)
        if (domain && !isMainPlatformHost(domain)) {
          map.set(domain, {
            partnerId: u.id,
            brandName: meta.white_label_config?.brand_name || meta.full_name || 'Agencia Partner',
          })
        }
      }

      if (data.users.length < perPage) break
      page += 1
    }

    g.__omnitagDomainCache = {
      expiresAt: now + DOMAIN_CACHE_TTL_MS,
      map,
    } satisfies DomainCacheEntry

    return map.get(cleanHost) || null
  } catch {
    return null
  }
}

/**
 * Devuelve la URL base pública que debe usarse para enlaces NFC, QR y WhatsApp de un negocio.
 * Si el negocio pertenece a una Agencia con dominio propio configurado, usa ese dominio (ej. https://app.suagencia.com).
 * De lo contrario usa https://www.omnitag.site.
 */
export async function getPublicBaseUrlForOwner(ownerId?: string | null): Promise<string> {
  const fallback = CANONICAL_PLATFORM_ORIGIN
  if (!ownerId) return fallback
  try {
    const adminClient = getAdminClient()
    const { data: ownerAuth } = await adminClient.auth.admin.getUserById(ownerId)
    const meta = ownerAuth?.user?.user_metadata || {}

    const targetAgencyId = (meta.parent_reseller_id as string) || (meta.is_reseller ? ownerId : null)
    if (!targetAgencyId) return fallback

    let agencyMeta = meta
    if (targetAgencyId !== ownerId) {
      const { data: parentAuth } = await adminClient.auth.admin.getUserById(targetAgencyId)
      agencyMeta = parentAuth?.user?.user_metadata || {}
    }

    const customDomain = normalizeDomain(agencyMeta.white_label_config?.custom_domain)
    if (customDomain && isValidCustomDomain(customDomain)) {
      return `https://${customDomain}`
    }
    // Sub-cliente o agencia usando el subdominio dedicado app.omnitag.site
    if (meta.parent_reseller_id || (meta.is_reseller && agencyMeta.white_label_config?.brand_name && agencyMeta.white_label_config.brand_name !== 'OmniTag')) {
      return AGENCY_PORTAL_BASE_URL
    }
    return fallback
  } catch {
    return fallback
  }
}
