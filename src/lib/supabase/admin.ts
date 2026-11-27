import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let adminClientInstance: SupabaseClient | null = null
let publicClientInstance: SupabaseClient | null = null

export function getAdminClient(): SupabaseClient {
  if (adminClientInstance) return adminClientInstance

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  adminClientInstance = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
  return adminClientInstance
}

/**
 * Cliente público sin cookies ni sesión para lecturas públicas rápidas y compatibles con caché.
 * Respeta RLS con el rol anon.
 */
export function getPublicClient(): SupabaseClient {
  if (publicClientInstance) return publicClientInstance

  publicClientInstance = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
  return publicClientInstance
}
