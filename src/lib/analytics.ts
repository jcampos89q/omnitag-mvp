import { getAdminClient } from '@/lib/supabase/admin'
import { headers } from 'next/headers'
import { after } from 'next/server'

export interface LogScanOptions {
  vcardId?: string
  menuId?: string
  loyaltyProgramId?: string
  deviceId?: string
  targetUserId?: string
  sourceType: 'vcard' | 'menu' | 'loyalty' | 'nfc_device' | 'qr' | 'wallet_pass'
  userAgent?: string
  country?: string
}

/**
 * Detecta con alta precisión el sistema operativo y el tipo de dispositivo del visitante
 */
export function detectDeviceAndOS(userAgent: string): { os: string; deviceType: string } {
  const ua = userAgent.toLowerCase()
  let os = 'Desktop'
  let deviceType = 'PC / Computadora'

  if (ua.includes('iphone')) {
    os = 'Apple'
    deviceType = 'iPhone'
  } else if (ua.includes('ipad')) {
    os = 'Apple'
    deviceType = 'iPad'
  } else if (ua.includes('android')) {
    os = 'Android'
    if (ua.includes('samsung') || ua.includes('sm-')) {
      deviceType = 'Samsung Galaxy'
    } else if (ua.includes('xiaomi') || ua.includes('redmi') || ua.includes('mi ')) {
      deviceType = 'Xiaomi / Redmi'
    } else if (ua.includes('huawei') || ua.includes('honor')) {
      deviceType = 'Huawei'
    } else if (ua.includes('pixel')) {
      deviceType = 'Google Pixel'
    } else if (ua.includes('motorola') || ua.includes('moto')) {
      deviceType = 'Motorola'
    } else {
      deviceType = 'Móvil Android'
    }
  } else if (ua.includes('macintosh') || ua.includes('mac os')) {
    os = 'Apple'
    deviceType = 'MacBook / Mac'
  } else if (ua.includes('windows')) {
    os = 'Windows'
    deviceType = 'PC Windows'
  } else if (ua.includes('linux')) {
    os = 'Linux'
    deviceType = 'Linux Desktop'
  }

  return { os, deviceType }
}

/**
 * Inserta el registro de escaneo directamente de forma robusta.
 * Importante: No invocar headers() dentro de callbacks de after() en Server Components (Next.js 16).
 */
export async function recordScanDirect(options: LogScanOptions): Promise<void> {
  try {
    const userAgent = options.userAgent || ''
    const country = options.country || 'Desconocido'

    const { os, deviceType } = detectDeviceAndOS(userAgent)
    const supabaseAdmin = getAdminClient()

    const { error } = await supabaseAdmin.from('scans').insert({
      vcard_id: options.vcardId || null,
      menu_id: options.menuId || null,
      loyalty_program_id: options.loyaltyProgramId || null,
      device_id: options.deviceId || null,
      target_user_id: options.targetUserId || null,
      source_type: options.sourceType,
      os,
      country,
      user_agent: userAgent ? `${deviceType} | ${userAgent.substring(0, 150)}` : deviceType,
    })

    if (error) {
      console.error('Error insertando escaneo en tabla scans:', error)
    }
  } catch (err) {
    console.error('Error registrando escaneo/visita:', err)
  }
}

/**
 * Registra una visita / escaneo de forma 100% asíncrona y no bloqueante (0ms en tiempo de respuesta).
 * Captura cabeceras durante el ciclo de renderizado antes de delegar la escritura a `after()`.
 */
export function recordPageViewScan(options: LogScanOptions): void {
  if (options.userAgent !== undefined && options.country !== undefined) {
    try {
      after(() => recordScanDirect(options))
    } catch {
      void recordScanDirect(options)
    }
    return
  }

  // Leer headers() dentro del contexto de request actual (memoizado por Next.js) y luego encolar en after()
  const headerPromise = headers()
    .then((h) => ({
      userAgent: options.userAgent || h.get('user-agent') || '',
      country: options.country || h.get('x-vercel-ip-country') || 'Desconocido',
    }))
    .catch(() => ({
      userAgent: options.userAgent || '',
      country: options.country || 'Desconocido',
    }))

  try {
    after(async () => {
      const resolved = await headerPromise
      await recordScanDirect({
        ...options,
        userAgent: resolved.userAgent,
        country: resolved.country,
      })
    })
  } catch {
    void headerPromise.then((resolved) =>
      recordScanDirect({
        ...options,
        userAgent: resolved.userAgent,
        country: resolved.country,
      })
    )
  }
}
