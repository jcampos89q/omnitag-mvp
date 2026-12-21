import { cache } from 'react'
import { unstable_cache, revalidateTag } from 'next/cache'
import { SupabaseClient } from '@supabase/supabase-js'
import { getAdminClient } from '@/lib/supabase/admin'
import type { PreloadedUserProfile } from '@/lib/auth/effectiveUser'

export interface UserPlanInfo {
  plan: 'free' | 'pro'
  isPro: boolean
  isAdmin: boolean
  workspaceId: string | null
  expiresAt: string | null
  daysLeft: number
  isExpired: boolean

  hasNfcCard: boolean
  hasReviewPlate: boolean
  hasActiveHardware: boolean
  hardwareType: 'vcard' | 'review_plate' | 'both' | null
  hardwareExpiresAt: string | null
  hardwareDaysLeft: number
  isHardwareActive: boolean

  isTrial: boolean
  trialDaysLeft: number
  trialExpiresAt: string | null

  isMonthlyPro: boolean

  canAccessVCard: boolean
  canAccessLeads: boolean
  canAccessReviewPlate: boolean
  canAccessFeedback: boolean
  canAccessGoogleBusiness: boolean
  canAccessAnalytics: boolean
  canAccessProSuite: boolean

  isDiscountEligible?: boolean
  discountDaysLeft?: number
  nfcCardToken?: string | null
  accountType?: string
}

const PLAN_L1_TTL_MS = 30_000

function getPlanL1Map(): Map<string, { expiresAt: number; value: UserPlanInfo }> {
  const g = globalThis as Record<string, unknown>
  if (!g.__omnitagUserPlanL1) {
    g.__omnitagUserPlanL1 = new Map<string, { expiresAt: number; value: UserPlanInfo }>()
  }
  return g.__omnitagUserPlanL1 as Map<string, { expiresAt: number; value: UserPlanInfo }>
}

export function invalidateUserPlanCache(userId?: string) {
  const store = getPlanL1Map()
  if (userId) {
    store.delete(userId)
  } else {
    store.clear()
  }
  try {
    revalidateTag('user-plan', { expire: 0 })
    if (userId) {
      revalidateTag(`user-plan:${userId}`, { expire: 0 })
    }
  } catch {
    // Ignorar fuera de Server Action / Route Handler
  }
}

function buildAnonymousPlan(): UserPlanInfo {
  return {
    plan: 'free',
    isPro: false,
    isAdmin: false,
    workspaceId: null,
    expiresAt: null,
    daysLeft: 0,
    isExpired: false,
    hasNfcCard: false,
    hasReviewPlate: false,
    hasActiveHardware: false,
    hardwareType: null,
    hardwareExpiresAt: null,
    hardwareDaysLeft: 0,
    isHardwareActive: false,
    isTrial: false,
    trialDaysLeft: 0,
    trialExpiresAt: null,
    isMonthlyPro: false,
    canAccessVCard: false,
    canAccessLeads: false,
    canAccessReviewPlate: false,
    canAccessFeedback: false,
    canAccessGoogleBusiness: false,
    canAccessAnalytics: false,
    canAccessProSuite: false,
    nfcCardToken: null,
  }
}

function buildAdminPlan(userId: string): UserPlanInfo {
  return {
    plan: 'pro',
    isPro: true,
    isAdmin: true,
    workspaceId: userId,
    expiresAt: null,
    daysLeft: 9999,
    isExpired: false,
    hasNfcCard: true,
    hasReviewPlate: true,
    hasActiveHardware: true,
    hardwareType: 'both',
    hardwareExpiresAt: null,
    hardwareDaysLeft: 9999,
    isHardwareActive: true,
    isTrial: false,
    trialDaysLeft: 0,
    trialExpiresAt: null,
    isMonthlyPro: true,
    canAccessVCard: true,
    canAccessLeads: true,
    canAccessReviewPlate: true,
    canAccessFeedback: true,
    canAccessGoogleBusiness: true,
    canAccessAnalytics: true,
    canAccessProSuite: true,
    nfcCardToken: null,
    accountType: 'admin',
  }
}

function evaluatePlanFromRows(
  userId: string,
  profile: Partial<PreloadedUserProfile> | null | undefined,
  nfcCards: any[] | null | undefined,
  devices: any[] | null | undefined
): UserPlanInfo {
  const now = new Date()
  if (profile?.is_admin) {
    return buildAdminPlan(userId)
  }

  const activeCards = nfcCards || []
  const activeDevices = devices || []

  const hasNfcCard =
    activeCards.some((c) => (c.nfc_batches as any)?.batch_type !== 'review_plate') ||
    activeDevices.some((d) => d.device_type === 'vcard') ||
    profile?.hardware_type === 'vcard' ||
    profile?.hardware_type === 'both'

  const hasReviewPlate =
    profile?.account_type === 'review_plate' ||
    activeDevices.some((d) => d.device_type === 'tap_to_rate') ||
    activeCards.some((c) => (c.nfc_batches as any)?.batch_type === 'review_plate') ||
    profile?.hardware_type === 'review_plate' ||
    profile?.hardware_type === 'both'

  const primaryNfcCard =
    activeCards.find((c) => (c.nfc_batches as any)?.batch_type !== 'review_plate') ||
    activeCards[0]

  const hardwareType: 'vcard' | 'review_plate' | 'both' | null =
    hasNfcCard && hasReviewPlate
      ? 'both'
      : hasNfcCard
      ? 'vcard'
      : hasReviewPlate
      ? 'review_plate'
      : null

  let latestHardwareExpires: Date | null = profile?.hardware_expires_at
    ? new Date(profile.hardware_expires_at)
    : null

  if (!latestHardwareExpires) {
    for (const card of activeCards) {
      if (card.claimed_at) {
        const days = card.plan_duration_days || 365
        const cardExpires = new Date(
          new Date(card.claimed_at).getTime() + days * 24 * 60 * 60 * 1000
        )
        if (!latestHardwareExpires || cardExpires > latestHardwareExpires) {
          latestHardwareExpires = cardExpires
        }
      }
    }
    for (const dev of activeDevices) {
      if (dev.created_at) {
        const devExpires = new Date(
          new Date(dev.created_at).getTime() + 365 * 24 * 60 * 60 * 1000
        )
        if (!latestHardwareExpires || devExpires > latestHardwareExpires) {
          latestHardwareExpires = devExpires
        }
      }
    }
  }

  const isHardwareActive = Boolean(latestHardwareExpires && latestHardwareExpires > now)
  const hardwareDaysLeft =
    isHardwareActive && latestHardwareExpires
      ? Math.max(
          1,
          Math.ceil((latestHardwareExpires.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        )
      : 0

  let trialEndDate: Date | null = profile?.trial_expires_at
    ? new Date(profile.trial_expires_at)
    : null

  if (!trialEndDate && isHardwareActive) {
    let startEpoch = 0
    for (const card of activeCards) {
      if (card.claimed_at) {
        const cTime = new Date(card.claimed_at).getTime()
        if (cTime > startEpoch) startEpoch = cTime
      }
    }
    for (const dev of activeDevices) {
      if (dev.created_at) {
        const dTime = new Date(dev.created_at).getTime()
        if (dTime > startEpoch) startEpoch = dTime
      }
    }
    if (startEpoch === 0 && latestHardwareExpires) {
      startEpoch = latestHardwareExpires.getTime() - 365 * 24 * 60 * 60 * 1000
    }
    if (startEpoch > 0) {
      trialEndDate = new Date(startEpoch + 30 * 24 * 60 * 60 * 1000)
    }
  }

  const isTrial = Boolean(trialEndDate && now <= trialEndDate)
  const trialDaysLeft =
    isTrial && trialEndDate
      ? Math.max(1, Math.ceil((trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
      : 0

  let isMonthlyPro = false
  let subDaysLeft = 0
  let subExpiresDate: Date | null = null

  if (profile?.subscription_expires_at) {
    subExpiresDate = new Date(profile.subscription_expires_at)
    if (subExpiresDate > now) {
      const isPastTrial = !trialEndDate || subExpiresDate.getTime() > trialEndDate.getTime()
      if (isPastTrial && !isTrial) {
        isMonthlyPro = true
        subDaysLeft = Math.max(
          1,
          Math.ceil((subExpiresDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        )
      }
    }
  }

  const canAccessProSuite = isTrial || isMonthlyPro
  const canAccessVCard = canAccessProSuite || (isHardwareActive && hasNfcCard)
  const canAccessLeads = canAccessProSuite || (isHardwareActive && hasNfcCard)
  const canAccessReviewPlate =
    canAccessProSuite || (isHardwareActive && (hasReviewPlate || hasNfcCard))
  const canAccessFeedback =
    canAccessProSuite || (isHardwareActive && (hasReviewPlate || hasNfcCard))
  const canAccessGoogleBusiness = canAccessProSuite || (isHardwareActive && hasReviewPlate)
  const canAccessAnalytics = canAccessProSuite || isHardwareActive

  const isPro = canAccessProSuite
  const isExpired = !canAccessProSuite && !isHardwareActive

  const daysLeft = canAccessProSuite
    ? isMonthlyPro
      ? subDaysLeft
      : trialDaysLeft
    : isHardwareActive
    ? hardwareDaysLeft
    : 0

  const effectiveExpiresAt = canAccessProSuite
    ? isMonthlyPro
      ? subExpiresDate?.toISOString() || null
      : trialEndDate?.toISOString() || null
    : isHardwareActive
    ? latestHardwareExpires?.toISOString() || null
    : null

  return {
    plan: isPro ? 'pro' : 'free',
    isPro,
    isAdmin: false,
    workspaceId: userId,
    expiresAt: effectiveExpiresAt,
    daysLeft,
    isExpired,
    hasNfcCard,
    hasReviewPlate,
    hasActiveHardware: isHardwareActive,
    hardwareType,
    hardwareExpiresAt: latestHardwareExpires ? latestHardwareExpires.toISOString() : null,
    hardwareDaysLeft,
    isHardwareActive,
    isTrial,
    trialDaysLeft,
    trialExpiresAt: trialEndDate ? trialEndDate.toISOString() : null,
    isMonthlyPro,
    canAccessVCard,
    canAccessLeads,
    canAccessReviewPlate,
    canAccessFeedback,
    canAccessGoogleBusiness,
    canAccessAnalytics,
    canAccessProSuite,
    isDiscountEligible: false,
    discountDaysLeft: 0,
    nfcCardToken: primaryNfcCard?.card_token || null,
    accountType: profile?.account_type || (hasReviewPlate ? 'review_plate' : 'professional'),
  }
}

// Data Cache persistente en Vercel entre arranques en frío (invalidada al instante con revalidateTag)
const fetchUserPlanNextCached = unstable_cache(
  async (userId: string): Promise<UserPlanInfo> => {
    const admin = getAdminClient()
    const [{ data: profile }, { data: nfcCards }, { data: devices }] = await Promise.all([
      admin
        .from('users')
        .select(
          'is_admin, created_at, subscription_expires_at, account_type, hardware_type, hardware_expires_at, trial_expires_at'
        )
        .eq('id', userId)
        .maybeSingle(),
      admin
        .from('nfc_cards')
        .select(
          'id, card_token, status, batch_id, claimed_at, plan_duration_days, nfc_batches(batch_type)'
        )
        .eq('claimed_by_user_id', userId)
        .eq('status', 'active'),
      admin
        .from('devices')
        .select('id, tag_id, device_type, is_active, created_at')
        .eq('user_id', userId)
        .eq('is_active', true),
    ])

    return evaluatePlanFromRows(userId, profile, nfcCards, devices)
  },
  ['omnitag-user-plan-v2'],
  { revalidate: 45, tags: ['user-plan', 'nfc-cards', 'public-devices', 'public-brand'] }
)

const getPlanPerRequest = cache(
  async (
    userId: string,
    supabase: SupabaseClient,
    preloadedProfile?: PreloadedUserProfile | null
  ): Promise<UserPlanInfo> => {
    // Fast-path 0ms: Super Admin ya verificado en getEffectiveUser -> cero consultas extra
    if (preloadedProfile?.is_admin) {
      return buildAdminPlan(userId)
    }

    const store = getPlanL1Map()
    const now = Date.now()
    const hit = store.get(userId)
    if (hit && hit.expiresAt > now) {
      return hit.value
    }

    let computed: UserPlanInfo
    try {
      computed = await fetchUserPlanNextCached(userId)
    } catch {
      const [profileRes, { data: nfcCards }, { data: devices }] = await Promise.all([
        preloadedProfile
          ? Promise.resolve({ data: preloadedProfile })
          : supabase
              .from('users')
              .select(
                'is_admin, created_at, subscription_expires_at, account_type, hardware_type, hardware_expires_at, trial_expires_at'
              )
              .eq('id', userId)
              .maybeSingle(),
        supabase
          .from('nfc_cards')
          .select(
            'id, card_token, status, batch_id, claimed_at, plan_duration_days, nfc_batches(batch_type)'
          )
          .eq('claimed_by_user_id', userId)
          .eq('status', 'active'),
        supabase
          .from('devices')
          .select('id, tag_id, device_type, is_active, created_at')
          .eq('user_id', userId)
          .eq('is_active', true),
      ])
      computed = evaluatePlanFromRows(userId, profileRes.data, nfcCards, devices)
    }

    store.set(userId, { expiresAt: now + PLAN_L1_TTL_MS, value: computed })
    return computed
  }
)

export async function getUserPlanInfo(
  supabase: SupabaseClient,
  userId?: string,
  preloadedProfile?: PreloadedUserProfile | null
): Promise<UserPlanInfo> {
  if (!userId) return buildAnonymousPlan()
  return getPlanPerRequest(userId, supabase, preloadedProfile)
}
