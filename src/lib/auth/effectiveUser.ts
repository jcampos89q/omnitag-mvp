import { cache } from 'react'
import { SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'

export interface PreloadedUserProfile {
  id: string
  email?: string | null
  full_name?: string | null
  is_admin?: boolean | null
  created_at?: string | null
  subscription_expires_at?: string | null
  account_type?: string | null
  industry?: string | null
  avatar_url?: string | null
  hardware_type?: string | null
  hardware_expires_at?: string | null
  trial_expires_at?: string | null
}

export interface EffectiveUser {
  id: string
  email?: string | null
  full_name?: string | null
  account_type: string
  industry: string
  avatar_url?: string | null
  user_metadata?: Record<string, any>
  profileSnapshot?: PreloadedUserProfile | null
}

export interface EffectiveUserResult {
  user: EffectiveUser | null
  realAdmin: {
    id: string
    email?: string | null
  } | null
  isImpersonating: boolean
  isRealAdmin: boolean
}

export const IMPERSONATE_COOKIE_NAME = 'omnitag_impersonate_user_id'
export const ADMIN_AGENCY_MODE_COOKIE = 'omnitag_admin_agency_mode'

const PROFILE_SELECT_COLUMNS =
  'id, email, full_name, is_admin, created_at, subscription_expires_at, account_type, industry, avatar_url, hardware_type, hardware_expires_at, trial_expires_at'

const resolveEffectiveUserPerRequest = cache(async (): Promise<EffectiveUserResult> => {
  const supabase = await createClient()
  const [{ data: { user: authUser } }, cookieStore] = await Promise.all([
    supabase.auth.getUser(),
    cookies(),
  ])

  if (!authUser) {
    return { user: null, realAdmin: null, isImpersonating: false, isRealAdmin: false }
  }

  const { data: profile } = await supabase
    .from('users')
    .select(PROFILE_SELECT_COLUMNS)
    .eq('id', authUser.id)
    .maybeSingle()

  const isAdmin = Boolean(profile?.is_admin)
  const targetUserId = cookieStore.get(IMPERSONATE_COOKIE_NAME)?.value

  if (targetUserId && targetUserId !== authUser.id) {
    let canImpersonate = isAdmin
    let targetMeta: Record<string, any> | undefined

    try {
      const { getAdminClient } = await import('@/lib/supabase/admin')
      const adminClient = getAdminClient()
      const { data: targetAuth } = await adminClient.auth.admin.getUserById(targetUserId)
      targetMeta = targetAuth?.user?.user_metadata
      if (!canImpersonate) {
        canImpersonate = targetMeta?.parent_reseller_id === authUser.id
      }
    } catch {
      if (!canImpersonate) canImpersonate = false
    }

    if (canImpersonate) {
      const { data: targetUser } = await supabase
        .from('users')
        .select(PROFILE_SELECT_COLUMNS)
        .eq('id', targetUserId)
        .maybeSingle()

      if (targetUser) {
        return {
          user: {
            id: targetUser.id,
            email: targetUser.email,
            full_name: targetUser.full_name,
            account_type: targetUser.account_type || 'professional',
            industry: targetUser.industry || 'general',
            avatar_url: targetUser.avatar_url,
            user_metadata: targetMeta,
            profileSnapshot: targetUser,
          },
          realAdmin: {
            id: authUser.id,
            email: authUser.email,
          },
          isImpersonating: true,
          isRealAdmin: isAdmin,
        }
      }
    }
  }

  return {
    user: {
      id: authUser.id,
      email: authUser.email,
      full_name: profile?.full_name,
      account_type: profile?.account_type || 'professional',
      industry: profile?.industry || 'general',
      avatar_url: profile?.avatar_url,
      user_metadata: authUser.user_metadata,
      profileSnapshot: profile,
    },
    realAdmin: null,
    isImpersonating: false,
    isRealAdmin: isAdmin,
  }
})

export async function getEffectiveUser(_supabase?: SupabaseClient): Promise<EffectiveUserResult> {
  return resolveEffectiveUserPerRequest()
}
