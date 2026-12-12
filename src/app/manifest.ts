import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'
import { getPartnerBrandById } from '@/lib/whitelabel'

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const headersList = await headers()
  const partnerId = headersList.get('x-partner-id')
  const partnerBrand = partnerId ? await getPartnerBrandById(partnerId) : null

  const appName = partnerBrand?.brand_name
    ? `${partnerBrand.brand_name} — Panel Móvil`
    : 'OmniTag — Panel de Negocio & Fidelización'
  const shortName = partnerBrand?.brand_name || 'OmniTag'

  return {
    id: '/dashboard',
    name: appName,
    short_name: shortName,
    description:
      'Gestiona tu vCard NFC, Reseñas Google con Escudo Anti-Quejas, Menús Digitales, Citas y Contactos CRM desde tu móvil.',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    categories: ['business', 'productivity', 'marketing'],
    icons: [
      {
        src: '/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Mi vCard Digital',
        short_name: 'Mi vCard',
        description: 'Editar y compartir mi tarjeta digital',
        url: '/dashboard/vcard',
        icons: [{ src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Reseñas Google',
        short_name: 'Reseñas',
        description: 'Escudo Anti-Quejas y enlaces de Google Reviews',
        url: '/dashboard/devices',
        icons: [{ src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Quejas Privadas',
        short_name: 'Quejas',
        description: 'Buzón privado retenido por el escudo',
        url: '/dashboard/feedback',
        icons: [{ src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Contactos CRM',
        short_name: 'Contactos',
        description: 'Prospectos y clientes capturados',
        url: '/dashboard/leads',
        icons: [{ src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  }
}
