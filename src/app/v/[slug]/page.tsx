import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { recordPageViewScan } from '@/lib/analytics'
import { getCachedVCardBundle } from '@/lib/publicDataCache'
import PublicVCardView from '@/components/public/PublicVCardView'

export function buildVCardMetadata(vcard: any, slug: string): Metadata {
  if (!vcard) {
    return {
      title: 'Perfil Digital | OmniTag',
    }
  }

  const isBusiness = vcard.card_type === 'business'
  const titleName = isBusiness
    ? vcard.first_name || vcard.company_name || 'Perfil Empresarial'
    : [vcard.first_name, vcard.last_name].filter(Boolean).join(' ') || 'Contacto'

  const subtitle = vcard.job_title
    ? `${vcard.job_title}${vcard.company_name ? ` • ${vcard.company_name}` : ''}`
    : vcard.company_name || 'Tarjeta de Presentación Digital'

  const description = vcard.bio || `${subtitle}. Conecta, guarda mis datos de contacto o comunícate conmigo.`
  const imageUrl = vcard.cover_url || vcard.avatar_url || ''

  return {
    title: `${titleName} | ${subtitle}`,
    description,
    openGraph: {
      title: titleName,
      description,
      url: `https://www.omnitag.site/v/${slug}`,
      siteName: 'OmniTag',
      images: imageUrl
        ? [
            {
              url: imageUrl,
              width: 1200,
              height: 630,
              alt: titleName,
            },
          ]
        : [],
      type: 'profile',
    },
    twitter: {
      card: 'summary_large_image',
      title: titleName,
      description,
      images: imageUrl ? [imageUrl] : [],
    },
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const bundle = await getCachedVCardBundle(slug)
  return buildVCardMetadata(bundle?.vcard, slug)
}

export default async function PublicVCardPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const bundle = await getCachedVCardBundle(slug)

  if (!bundle) {
    notFound()
  }

  // Registrar visita de forma asíncrona (0ms bloqueantes)
  recordPageViewScan({
    vcardId: bundle.vcard.id,
    targetUserId: bundle.vcard.user_id,
    sourceType: 'vcard',
  })

  return <PublicVCardView bundle={bundle} />
}
