import {
  Plus_Jakarta_Sans,
  Outfit,
  Space_Grotesk,
  Playfair_Display,
  Poppins,
} from 'next/font/google'
import type { ThemeConfig } from '@/lib/themes'

const jakartaFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  display: 'swap',
  preload: false,
})

const outfitFont = Outfit({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  display: 'swap',
  preload: false,
})

const spaceGroteskFont = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  display: 'swap',
  preload: false,
})

const playfairFont = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '600', '700', '900'],
  display: 'swap',
  preload: false,
})

const poppinsFont = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  preload: false,
})

/**
 * Devuelve la clase CSS auto-hospedada de Next.js para la tipografía del tema,
 * eliminando bloqueos de renderizado por peticiones externas a fonts.googleapis.com.
 */
export function getSelfHostedThemeFontClassName(fontFamily: ThemeConfig['font_family']): string {
  switch (fontFamily) {
    case 'outfit':
      return outfitFont.className
    case 'space_grotesk':
      return spaceGroteskFont.className
    case 'playfair':
      return playfairFont.className
    case 'poppins':
      return poppinsFont.className
    case 'jakarta':
    default:
      return jakartaFont.className
  }
}
