import { notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import FilterClient from './FilterClient'
import { resolveTheme } from '@/lib/themes'
import { getSelfHostedThemeFontClassName } from '@/lib/themeFonts'
import { getCachedDeviceByTag, hasSupabaseAuthCookie } from '@/lib/publicDataCache'
import { getServerDictionary } from '@/lib/i18n/server'

export default async function ReviewFilterPage({
  params,
}: {
  params: Promise<{ tag_id: string }>
}) {
  const rawTagId = (await params).tag_id
  const cleanTagId = decodeURIComponent(rawTagId || '').trim()

  const [device, { dict }, cookieStore] = await Promise.all([
    getCachedDeviceByTag(cleanTagId),
    getServerDictionary(),
    cookies(),
  ])

  if (!device || !device.review_filter_enabled || !device.redirect_url) {
    notFound()
  }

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
