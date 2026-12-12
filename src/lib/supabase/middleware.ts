import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { detectLocaleFromHeaders, LOCALE_COOKIE_NAME, type Locale } from '@/lib/i18n/config'

function hasFreshSupabaseAccessToken(request: NextRequest): boolean {
  try {
    const allCookies = request.cookies.getAll()
    const authCookies = allCookies
      .filter((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token'))
      .sort((a, b) => a.name.localeCompare(b.name))

    if (authCookies.length === 0) return false

    let raw = authCookies.map((c) => c.value).join('')
    if (raw.startsWith('base64-')) {
      raw = Buffer.from(raw.slice(7), 'base64').toString('utf8')
    } else if (raw.startsWith('%')) {
      raw = decodeURIComponent(raw)
    }

    const sessionObj = JSON.parse(raw)
    const accessToken: string | undefined = sessionObj?.access_token
    if (!accessToken) return false

    const payloadPart = accessToken.split('.')[1]
    if (!payloadPart) return false

    const payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'))
    const exp = Number(payload?.exp || 0)
    // Si al JWT le quedan más de 2 minutos de vigencia, no requiere Set-Cookie de refresh en Middleware
    // (la verificación criptográfica completa supabase.auth.getUser() ocurre en el Server Component).
    return exp * 1000 - Date.now() > 120_000
  } catch {
    return false
  }
}

export async function updateSession(
  request: NextRequest,
  customContext?: {
    partnerId?: string
    customDomain?: string
    agencyPortal?: boolean
    rewriteToPath?: string
    locale?: Locale
  }
) {
  const pathname = request.nextUrl.pathname
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-current-path', pathname)

  // Detección de idioma por región geográfica, cabecera de navegador o cookie previa
  const detectedLocale = customContext?.locale || detectLocaleFromHeaders(request.headers, request.cookies)
  requestHeaders.set('x-locale', detectedLocale)

  if (customContext?.partnerId) {
    requestHeaders.set('x-partner-id', customContext.partnerId)
  }
  if (customContext?.customDomain) {
    requestHeaders.set('x-custom-domain', customContext.customDomain)
  }
  if (customContext?.agencyPortal) {
    requestHeaders.set('x-agency-portal', 'true')
  }

  const buildResponse = () => {
    let res: NextResponse
    if (customContext?.rewriteToPath) {
      const rewriteUrl = request.nextUrl.clone()
      rewriteUrl.pathname = customContext.rewriteToPath
      res = NextResponse.rewrite(rewriteUrl, {
        request: { headers: requestHeaders },
      })
    } else {
      res = NextResponse.next({
        request: { headers: requestHeaders },
      })
    }

    // Persistir cookie si el usuario es nuevo para que el cliente la conozca
    if (!request.cookies.get(LOCALE_COOKIE_NAME)) {
      res.cookies.set(LOCALE_COOKIE_NAME, detectedLocale, {
        path: '/',
        maxAge: 31536000,
        sameSite: 'lax',
      })
    }

    return res
  }

  let supabaseResponse = buildResponse()

  // Solo verificar y refrescar sesión de Auth en rutas protegidas del Dashboard o Auth
  // Rutas públicas (/v/, /m/, /b/, /l/, /r/, /) cargan al instante sin latencia de Auth
  const effectivePath = customContext?.rewriteToPath || pathname
  const isDashboardRoute = effectivePath.startsWith('/dashboard')
  const isAuthRoute =
    effectivePath.startsWith('/auth') ||
    effectivePath === '/login' ||
    effectivePath === '/register' ||
    effectivePath === '/forgot-password' ||
    effectivePath === '/reset-password'

  if (!isDashboardRoute && !isAuthRoute) {
    return supabaseResponse
  }

  // En rutas del Dashboard: si el access_token aún está fresco (>2 min para expirar),
  // evitamos un viaje HTTP extra en Middleware porque el Server Component verifica supabase.auth.getUser().
  // Si está próximo a expirar (<2 min) o ausente, refrescamos la sesión aquí donde sí se pueden escribir cookies.
  if (isDashboardRoute && hasFreshSupabaseAccessToken(request)) {
    return supabaseResponse
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = buildResponse()
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Solo refresca si es ruta que realmente utiliza sesión de usuario autenticado
  await supabase.auth.getUser()

  return supabaseResponse
}
