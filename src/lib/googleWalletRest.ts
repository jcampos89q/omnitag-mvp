import crypto from 'crypto'

let cachedToken: { token: string; expiresAt: number } | null = null

function sanitizeWalletId(str: string): string {
  return str.replace(/[^a-zA-Z0-9_\-\.]/g, '_')
}

function base64url(input: string | Buffer): string {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input)
  return buf
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

export async function getGoogleWalletAccessToken(): Promise<{
  token?: string
  error?: string
}> {
  const clientEmail = process.env.GOOGLE_WALLET_CLIENT_EMAIL
  const privateKey = process.env.GOOGLE_WALLET_PRIVATE_KEY

  if (!clientEmail || !privateKey) {
    return { error: 'Credenciales de Google Wallet no configuradas en variables de entorno.' }
  }

  const now = Math.floor(Date.now() / 1000)

  if (cachedToken && cachedToken.expiresAt > now + 300) {
    return { token: cachedToken.token }
  }

  try {
    let formattedKey = privateKey.trim()
    if (
      (formattedKey.startsWith('"') && formattedKey.endsWith('"')) ||
      (formattedKey.startsWith("'") && formattedKey.endsWith("'"))
    ) {
      formattedKey = formattedKey.slice(1, -1).trim()
    }
    formattedKey = formattedKey
      .replace(/\\r\\n/g, '\n')
      .replace(/\\n/g, '\n')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')

    const header = { alg: 'RS256', typ: 'JWT' }
    const payload = {
      iss: clientEmail,
      scope: 'https://www.googleapis.com/auth/wallet_object.issuer',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    }

    const encodedHeader = base64url(JSON.stringify(header))
    const encodedPayload = base64url(JSON.stringify(payload))
    const signatureInput = `${encodedHeader}.${encodedPayload}`

    const signer = crypto.createSign('RSA-SHA256')
    signer.update(signatureInput)
    const signature = signer.sign(formattedKey)
    const jwt = `${signatureInput}.${base64url(signature)}`

    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: jwt,
      }),
    })

    const data = await response.json()
    if (!response.ok || !data.access_token) {
      console.error('Error obteniendo token OAuth2 de Google Wallet:', data)
      return {
        error: data.error_description || data.error || 'Error al autenticar con Google Cloud.',
      }
    }

    cachedToken = {
      token: data.access_token,
      expiresAt: now + (data.expires_in || 3600),
    }

    return { token: data.access_token }
  } catch (err: any) {
    console.error('Error generando OAuth2 JWT:', err)
    return { error: err.message || 'Error en la firma criptográfica para Google Wallet.' }
  }
}

/**
 * Despacha un mensaje a un recurso (Class u Object) de Google Wallet usando TEXT_AND_NOTIFY
 * para activar la notificación Push real en la pantalla del teléfono (con fallback a TEXT si supera cuota de 3/24h).
 */
async function postWalletMessageWithNotifyFallback(params: {
  endpointUrl: string
  token: string
  header: string
  body: string
  msgId: string
}): Promise<{ ok: boolean; status: number; result: any }> {
  const sendWithType = async (messageType: 'TEXT_AND_NOTIFY' | 'TEXT') => {
    const res = await fetch(params.endpointUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: {
          id: `${params.msgId}_${messageType.toLowerCase()}`,
          header: params.header,
          body: params.body,
          messageType,
        },
      }),
    })
    const result = await res.json().catch(() => ({}))
    return { ok: res.ok, status: res.status, result }
  }

  // 1. Intentar TEXT_AND_NOTIFY para disparar notificación Push en pantalla de bloqueo Android
  const primary = await sendWithType('TEXT_AND_NOTIFY')
  if (primary.ok || primary.status === 404 || primary.status === 403 || primary.status === 401) {
    return primary
  }

  // 2. Si Google devuelve 400 (ej. límite de 3 notificaciones push por 24h alcanzado o restricción de clase), entregar como TEXT
  return await sendWithType('TEXT')
}

/**
 * Envía un mensaje Push masivo (Broadcast) a todos los miembros del programa de fidelización
 * compatible con pases _v4, _v3, _v2 y legacy.
 */
export async function sendLoyaltyPushMessage(params: {
  programSlug: string
  title: string
  body: string
  actionUrl?: string
  actionLabel?: string
}): Promise<{
  success: boolean
  error?: string
  needsApiEnable?: boolean
  data?: any
}> {
  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID
  if (!issuerId) {
    return { success: false, error: 'Falta configurar GOOGLE_WALLET_ISSUER_ID.' }
  }

  const { token, error: tokenError } = await getGoogleWalletAccessToken()
  if (tokenError || !token) {
    return { success: false, error: tokenError || 'No se pudo obtener autorización de Google.' }
  }

  const candidateSuffixes = [
    sanitizeWalletId(`loyalty_${params.programSlug}_v4`),
    sanitizeWalletId(`loyalty_${params.programSlug}_v3`),
    sanitizeWalletId(`loyalty_${params.programSlug}_v2`),
    sanitizeWalletId(`loyalty_${params.programSlug}`),
  ]

  const formattedBody = params.actionUrl
    ? `${params.body}\n\n👉 ${params.actionLabel || 'Ver Enlace'}: ${params.actionUrl}`
    : params.body

  const msgId = `loy_${Date.now()}`

  try {
    let deliveredCount = 0
    let lastResult: any = null
    let lastStatus = 404

    for (const suffix of candidateSuffixes) {
      const classId = `${issuerId}.${suffix}`
      const url = `https://walletobjects.googleapis.com/walletobjects/v1/loyaltyClass/${encodeURIComponent(classId)}/addMessage`

      const attempt = await postWalletMessageWithNotifyFallback({
        endpointUrl: url,
        token,
        header: params.title,
        body: formattedBody,
        msgId,
      })

      lastResult = attempt.result
      lastStatus = attempt.status

      if (attempt.ok) {
        deliveredCount += 1
      } else if (attempt.status !== 404) {
        const errorMsg = attempt.result?.error?.message || 'Error de Google Wallet API'
        const isApiDisabled =
          attempt.result?.error?.status === 'PERMISSION_DENIED' &&
          errorMsg.includes('Google Wallet API has not been used')
        return {
          success: false,
          error: errorMsg,
          needsApiEnable: isApiDisabled,
          data: attempt.result,
        }
      }
    }

    if (deliveredCount === 0 && lastStatus === 404) {
      return {
        success: false,
        error:
          'Aún ningún cliente ha guardado esta tarjeta de sellos en Google Wallet. Guarda al menos un pase en un teléfono Android para activar el canal Push.',
        data: lastResult,
      }
    }

    return { success: true, data: lastResult }
  } catch (err: any) {
    console.error('Error enviando mensaje push a Google Wallet:', err)
    return {
      success: false,
      error: err.message || 'Fallo de conexión al enviar el mensaje push.',
    }
  }
}

/**
 * Actualiza los sellos de un cliente en su Google Wallet en tiempo real (_v4 con fallback a _v2 y sin sufijo)
 */
export async function updateLoyaltyMemberStamps(params: {
  programSlug: string
  customerPhone: string
  newStamps: number
  totalRequired: number
  rewardTitle: string
}): Promise<{
  success: boolean
  error?: string
  data?: any
}> {
  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID
  if (!issuerId) return { success: false, error: 'Issuer ID no configurado.' }

  const { token, error: tokenError } = await getGoogleWalletAccessToken()
  if (tokenError || !token) return { success: false, error: tokenError }

  const cleanPhone = params.customerPhone.replace(/\D/g, '') || 'client'
  const candidateObjectSuffixes = [
    sanitizeWalletId(`loyalty_${params.programSlug}_${cleanPhone}_v4`),
    sanitizeWalletId(`loyalty_${params.programSlug}_${cleanPhone}_v2`),
    sanitizeWalletId(`loyalty_${params.programSlug}_${cleanPhone}`),
  ]

  const patchPayload = {
    loyaltyPoints: {
      label: 'Sellos Acumulados',
      balance: {
        string: `${params.newStamps} de ${params.totalRequired} sellos ⭐`,
      },
    },
    textModulesData: [
      {
        header: '🎁 Premio por Completar',
        body: params.rewardTitle,
      },
      {
        header: 'Progreso del Club',
        body: `Llevas ${params.newStamps} de ${params.totalRequired} sellos acumulados en tus visitas.`,
      },
    ],
  }

  try {
    let lastErr: string | undefined
    for (const suffix of candidateObjectSuffixes) {
      const objectId = `${issuerId}.${suffix}`
      const url = `https://walletobjects.googleapis.com/walletobjects/v1/loyaltyObject/${encodeURIComponent(objectId)}`
      const res = await fetch(url, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(patchPayload),
      })
      const result = await res.json().catch(() => ({}))
      if (res.ok) {
        return { success: true, data: result }
      }
      lastErr = result?.error?.message
      if (res.status !== 404) break
    }

    return { success: false, error: lastErr }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

/**
 * Envía una notificación Push real (TEXT_AND_NOTIFY) a todas las personas que guardaron
 * una vCard en su Google Wallet, resolviendo automáticamente _v4, _v3, _v2 y legacy,
 * notificando tanto a los objetos activos (para alerta en pantalla de bloqueo) como a la clase.
 */
export async function sendVCardPushMessage(params: {
  vcardSlug: string
  issuerName?: string
  title: string
  body: string
  actionUrl?: string
  actionLabel?: string
}): Promise<{
  success: boolean
  error?: string
  needsApiEnable?: boolean
  recipientsNotified?: number
  data?: any
}> {
  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID
  if (!issuerId) {
    return { success: false, error: 'Falta configurar GOOGLE_WALLET_ISSUER_ID.' }
  }

  const { token, error: tokenError } = await getGoogleWalletAccessToken()
  if (tokenError || !token) {
    return { success: false, error: tokenError || 'No se pudo obtener autorización de Google.' }
  }

  const candidateSuffixes = [
    sanitizeWalletId(`vcard_${params.vcardSlug}_v4`),
    sanitizeWalletId(`vcard_${params.vcardSlug}_v3`),
    sanitizeWalletId(`vcard_${params.vcardSlug}_v2`),
    sanitizeWalletId(`vcard_${params.vcardSlug}`),
  ]

  const formattedBody = params.actionUrl
    ? `${params.body}\n\n👉 ${params.actionLabel || 'Abrir Enlace'}: ${params.actionUrl}`
    : params.body

  const msgId = `vc_${Date.now()}`

  try {
    let matchedClasses = 0
    let objectsNotified = 0
    let lastResult: any = null

    for (const suffix of candidateSuffixes) {
      const classId = `${issuerId}.${suffix}`

      // 1. Verificar si esta versión de clase existe en Google Wallet
      const checkRes = await fetch(
        `https://walletobjects.googleapis.com/walletobjects/v1/genericClass/${encodeURIComponent(classId)}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
        }
      )

      if (checkRes.status === 404) {
        continue
      }

      if (!checkRes.ok) {
        const errBody = await checkRes.json().catch(() => ({}))
        const errorMsg = errBody?.error?.message || 'Error consultando Google Wallet API'
        const isApiDisabled =
          errBody?.error?.status === 'PERMISSION_DENIED' &&
          errorMsg.includes('Google Wallet API has not been used')
        return {
          success: false,
          error: errorMsg,
          needsApiEnable: isApiDisabled,
          data: errBody,
        }
      }

      matchedClasses += 1

      // 2. Listar todos los pases (genericObject) activos bajo esta clase y disparar TEXT_AND_NOTIFY
      //    (En Generic Passes de Google Wallet, la alerta Push en pantalla de bloqueo se dispara a nivel Object)
      const listObjRes = await fetch(
        `https://walletobjects.googleapis.com/walletobjects/v1/genericObject?classId=${encodeURIComponent(classId)}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
        }
      )

      if (listObjRes.ok) {
        const listObjData = await listObjRes.json().catch(() => ({}))
        const objects: any[] = Array.isArray(listObjData?.resources) ? listObjData.resources : []

        for (const obj of objects) {
          if (!obj?.id) continue

          // Si incluye URL de acción, actualizar también los botones interactivos del pase
          if (params.actionUrl && /^https?:\/\//i.test(params.actionUrl)) {
            const existingUris: any[] = Array.isArray(obj?.linksModuleData?.uris)
              ? obj.linksModuleData.uris.filter((u: any) => u?.uri !== params.actionUrl)
              : []
            const updatedUris = [
              {
                uri: params.actionUrl,
                description: params.actionLabel || params.title,
              },
              ...existingUris.slice(0, 4),
            ]
            await fetch(
              `https://walletobjects.googleapis.com/walletobjects/v1/genericObject/${encodeURIComponent(obj.id)}`,
              {
                method: 'PATCH',
                headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  linksModuleData: { uris: updatedUris },
                }),
              }
            ).catch(() => {})
          }

          const objMsg = await postWalletMessageWithNotifyFallback({
            endpointUrl: `https://walletobjects.googleapis.com/walletobjects/v1/genericObject/${encodeURIComponent(obj.id)}/addMessage`,
            token,
            header: params.title,
            body: formattedBody,
            msgId,
          })

          if (objMsg.ok) {
            objectsNotified += 1
            lastResult = objMsg.result
          }
        }
      }

      // 3. Registrar también el mensaje en la clase para futuros contactos que guarden el pase
      const classMsg = await postWalletMessageWithNotifyFallback({
        endpointUrl: `https://walletobjects.googleapis.com/walletobjects/v1/genericClass/${encodeURIComponent(classId)}/addMessage`,
        token,
        header: params.title,
        body: formattedBody,
        msgId,
      })
      if (classMsg.ok) {
        lastResult = classMsg.result
      }
    }

    // 4. Si aún nadie había guardado esta vCard en Google Wallet, inicializar la clase _v4 automáticamente
    if (matchedClasses === 0) {
      const v4ClassId = `${issuerId}.${sanitizeWalletId(`vcard_${params.vcardSlug}_v4`)}`
      const createClassRes = await fetch(
        'https://walletobjects.googleapis.com/walletobjects/v1/genericClass',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            id: v4ClassId,
            issuerName: params.issuerName || 'OmniTag',
            reviewStatus: 'UNDER_REVIEW',
          }),
        }
      )

      if (createClassRes.ok) {
        const classMsg = await postWalletMessageWithNotifyFallback({
          endpointUrl: `https://walletobjects.googleapis.com/walletobjects/v1/genericClass/${encodeURIComponent(v4ClassId)}/addMessage`,
          token,
          header: params.title,
          body: formattedBody,
          msgId,
        })
        return {
          success: true,
          recipientsNotified: 0,
          data: classMsg.result,
        }
      }

      return {
        success: false,
        error:
          'Aún ningún contacto ha guardado esta vCard en Google Wallet. Abre tu vCard pública en un teléfono Android y toca "Añadir a Google Wallet" para activar los pases.',
      }
    }

    return {
      success: true,
      recipientsNotified: objectsNotified,
      data: lastResult,
    }
  } catch (err: any) {
    console.error('Error enviando mensaje push a vCard en Google Wallet:', err)
    return {
      success: false,
      error: err.message || 'Fallo de conexión al enviar el mensaje push.',
    }
  }
}
