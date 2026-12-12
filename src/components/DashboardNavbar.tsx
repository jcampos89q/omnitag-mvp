'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { 
  Home, 
  UserCircle, 
  Smartphone, 
  MessageSquareWarning, 
  BarChart3, 
  LogOut, 
  Coffee,
  Users,
  CreditCard,
  Gift,
  QrCode,
  ShieldCheck,
  Star,
  Sparkles,
  Scissors,
  Globe,
  ExternalLink,
  Disc,
  MapPin,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Building2,
  LayoutGrid,
  ArrowLeft,
  X,
  Crown,
  ChevronRight,
  Download
} from 'lucide-react'
import { logout } from '@/app/auth/actions'
import NotificationBell from './NotificationBell'
import LanguageSelector from './LanguageSelector'
import { triggerPwaInstallModal } from './PwaInstallPrompt'
import { useTranslation } from '@/lib/i18n/context'
import { UserPlanInfo } from '@/lib/plans'
import { getIndustryConfig, normalizeIndustry } from '@/lib/industries'
import type { WhiteLabelBrandConfig } from '@/lib/whitelabel'

interface NavItem {
  name: string
  href: string
  icon: any
  badge?: string
  accent?: boolean
  adminOnly?: boolean
  section?: string
  priority?: boolean
  colorClass?: string
  iconBgClass?: string
  description?: string
}

const baseNavItems: NavItem[] = [
  {
    name: 'Menú Principal',
    href: '/dashboard',
    icon: LayoutGrid,
    section: 'principal',
    colorClass: 'from-slate-50 to-white border-slate-200',
    iconBgClass: 'bg-slate-900 text-white',
    description: 'Cuadrícula visual de todas tus herramientas'
  },
  {
    name: 'Mi vCard Digital',
    href: '/dashboard/vcard',
    icon: UserCircle,
    section: 'creaciones',
    colorClass: 'from-violet-50/80 to-white border-violet-200',
    iconBgClass: 'bg-violet-600 text-white',
    description: 'Tarjeta de contacto digital y redes'
  },
  {
    name: 'Estudio QR (Imprimibles)',
    href: '/dashboard/qr-studio',
    icon: QrCode,
    badge: 'HD',
    section: 'creaciones',
    colorClass: 'from-indigo-50/80 to-white border-indigo-200',
    iconBgClass: 'bg-indigo-600 text-white',
    description: 'Diseña e imprime QRs para mesas o mostrador'
  },
  {
    name: 'Reseñas Google & NFC',
    href: '/dashboard/devices',
    icon: Star,
    section: 'creaciones',
    colorClass: 'from-amber-50/80 to-white border-amber-200',
    iconBgClass: 'bg-amber-500 text-white',
    description: 'Escudo 5★ y placas inteligentes NFC'
  },
  {
    name: 'Google Maps & SEO',
    href: '/dashboard/google-business',
    icon: MapPin,
    badge: 'IA',
    section: 'creaciones',
    colorClass: 'from-sky-50/80 to-white border-sky-200',
    iconBgClass: 'bg-sky-600 text-white',
    description: 'Posicionamiento local de tu negocio'
  },
  {
    name: 'Menú & Catálogo',
    href: '/dashboard/menus',
    icon: Coffee,
    section: 'creaciones',
    colorClass: 'from-orange-50/80 to-white border-orange-200',
    iconBgClass: 'bg-orange-500 text-white',
    description: 'Productos, platos, precios y turnos'
  },
  {
    name: 'Comandas & Ventas',
    href: '/dashboard/comandas',
    icon: UtensilsCrossed,
    badge: 'En Vivo',
    section: 'creaciones',
    colorClass: 'from-emerald-50/80 to-white border-emerald-200',
    iconBgClass: 'bg-emerald-600 text-white',
    description: 'Pedidos recibidos en tiempo real'
  },
  {
    name: 'Agendas & Citas',
    href: '/dashboard/appointments',
    icon: Scissors,
    badge: '24/7',
    section: 'creaciones',
    colorClass: 'from-pink-50/80 to-white border-pink-200',
    iconBgClass: 'bg-pink-600 text-white',
    description: 'Reservas por especialista y horarios'
  },
  {
    name: 'Tarjetas de Regalo',
    href: '/dashboard/gift-cards',
    icon: Gift,
    badge: 'VIP',
    section: 'creaciones',
    colorClass: 'from-purple-50/80 to-white border-purple-200',
    iconBgClass: 'bg-purple-600 text-white',
    description: 'Gift Cards con saldo y código QR'
  },
  {
    name: 'Fidelización & Sellos',
    href: '/dashboard/loyalty',
    icon: Sparkles,
    section: 'creaciones',
    colorClass: 'from-fuchsia-50/80 to-white border-fuchsia-200',
    iconBgClass: 'bg-fuchsia-600 text-white',
    description: 'Tarjetas de sellos para clientes frecuentes'
  },
  {
    name: 'Ruleta de Premios',
    href: '/dashboard/ruleta',
    icon: Disc,
    badge: 'Juegos',
    section: 'creaciones',
    colorClass: 'from-amber-50/80 to-white border-amber-200',
    iconBgClass: 'bg-amber-600 text-white',
    description: 'Ruleta y Raspa y Gana interactivo'
  },
  {
    name: 'Contactos (CRM)',
    href: '/dashboard/leads',
    icon: Users,
    section: 'gestion',
    colorClass: 'from-teal-50/80 to-white border-teal-200',
    iconBgClass: 'bg-teal-600 text-white',
    description: 'Base de datos de clientes capturados'
  },
  {
    name: 'Quejas Privadas',
    href: '/dashboard/feedback',
    icon: MessageSquareWarning,
    section: 'gestion',
    colorClass: 'from-rose-50/80 to-white border-rose-200',
    iconBgClass: 'bg-rose-600 text-white',
    description: 'Buzón retenido por el escudo 1-2★'
  },
  {
    name: 'Estadísticas',
    href: '/dashboard/analytics',
    icon: BarChart3,
    section: 'gestion',
    colorClass: 'from-blue-50/80 to-white border-blue-200',
    iconBgClass: 'bg-blue-600 text-white',
    description: 'Métricas de escaneos y visitas'
  },
  {
    name: 'Suscripción',
    href: '/dashboard/billing',
    icon: CreditCard,
    accent: true,
    section: 'cuenta',
    colorClass: 'from-emerald-50/80 to-white border-emerald-200',
    iconBgClass: 'bg-emerald-600 text-white',
    description: 'Estado de tu plan y métodos de pago'
  },
]

export default function DashboardNavbar({ 
  userEmail,
  userId,
  isAdmin = false,
  isRealSuperAdmin = false,
  isReseller = false,
  userIndustry = 'general',
  accountType = 'professional',
  planInfo,
  whiteLabelBrand,
  isWhiteLabeledClient = false,
}: { 
  userEmail?: string 
  userId?: string
  isAdmin?: boolean
  isRealSuperAdmin?: boolean
  isReseller?: boolean
  userIndustry?: string
  accountType?: string
  planInfo?: UserPlanInfo
  whiteLabelBrand?: WhiteLabelBrandConfig
  isWhiteLabeledClient?: boolean
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { dict, locale } = useTranslation()
  const isEn = locale === 'en'
  const [isGridLauncherOpen, setIsGridLauncherOpen] = useState(false)

  const normalizedIndustry = normalizeIndustry(userIndustry)
  const industryConfig = getIndustryConfig(userIndustry)

  const brandName = (!isAdmin && whiteLabelBrand?.brand_name) ? whiteLabelBrand.brand_name : 'OmniTag'
  const brandLogo = (!isAdmin && whiteLabelBrand?.logo_url) ? whiteLabelBrand.logo_url : '/logo-light.png'
  const externalWebUrl = isWhiteLabeledClient ? (whiteLabelBrand?.website_url || '') : '/'

  // Filtrado de módulos disponibles según el rol y plan
  let filteredBaseItems: NavItem[] = []

  const canAccessProSuite = Boolean(isAdmin || planInfo?.canAccessProSuite)
  const hasNfc = Boolean(planInfo?.hasNfcCard || accountType === 'professional')
  const hasPlate = Boolean(planInfo?.hasReviewPlate || accountType === 'review_plate')

  if (canAccessProSuite) {
    filteredBaseItems = baseNavItems.filter(item => {
      if (industryConfig.hiddenHrefs && industryConfig.hiddenHrefs.includes(item.href)) {
        return false
      }
      if (normalizedIndustry !== 'health' && item.href === '/dashboard/patients') return false
      return true
    })

    if (normalizedIndustry === 'health') {
      filteredBaseItems.splice(1, 0, { 
        name: isEn ? 'Patients & EHR' : 'Pacientes & ECE', 
        href: '/dashboard/patients', 
        icon: Stethoscope, 
        badge: isEn ? 'Medical' : 'Médico', 
        section: 'creaciones',
        colorClass: 'from-cyan-50/80 to-white border-cyan-200',
        iconBgClass: 'bg-cyan-600 text-white',
        description: isEn ? 'Electronic Health Records & history' : 'Expediente Clínico Electrónico e historial'
      })
    }
  } else {
    const allowedHrefs: string[] = ['/dashboard']
    if (hasNfc) {
      allowedHrefs.push('/dashboard/vcard', '/dashboard/leads', '/dashboard/devices', '/dashboard/feedback', '/dashboard/analytics')
    }
    if (hasPlate) {
      if (!allowedHrefs.includes('/dashboard/devices')) allowedHrefs.push('/dashboard/devices')
      if (!allowedHrefs.includes('/dashboard/feedback')) allowedHrefs.push('/dashboard/feedback')
      if (!allowedHrefs.includes('/dashboard/analytics')) allowedHrefs.push('/dashboard/analytics')
    }
    if (!hasNfc && !hasPlate) {
      allowedHrefs.push('/dashboard/analytics')
    }
    allowedHrefs.push('/dashboard/billing')
    filteredBaseItems = baseNavItems.filter(item => allowedHrefs.includes(item.href))
  }

  // Adaptar nombres e iconos contextuales según el giro e idioma
  const getLocalizedItemName = (href: string, fallback: string) => {
    if (!isEn) return fallback
    switch (href) {
      case '/dashboard': return 'Main Menu'
      case '/dashboard/vcard': return 'My Digital vCard'
      case '/dashboard/qr-studio': return 'QR Studio (HD)'
      case '/dashboard/devices': return 'Google Reviews & NFC'
      case '/dashboard/google-business': return 'Google Maps & SEO'
      case '/dashboard/menus': return normalizedIndustry === 'retail' ? 'Online Catalog' : 'Digital Menu'
      case '/dashboard/comandas': return 'Kitchen & Orders'
      case '/dashboard/appointments': return 'Booking & Appointments'
      case '/dashboard/patients': return 'Patients & EHR'
      case '/dashboard/gift-cards': return 'Gift Cards'
      case '/dashboard/loyalty': return 'Loyalty Stamp Club'
      case '/dashboard/ruleta': return 'Prize Wheel'
      case '/dashboard/leads': return 'Contacts (CRM)'
      case '/dashboard/feedback': return 'Private Feedback'
      case '/dashboard/analytics': return 'Analytics'
      case '/dashboard/billing': return 'Subscription'
      case '/dashboard/settings': return 'Settings'
      default: return fallback
    }
  }

  filteredBaseItems = filteredBaseItems.map(item => {
    const override = industryConfig.routeLabels[item.href]
    let currentIcon = item.icon

    if (item.href === '/dashboard/menus' && normalizedIndustry === 'retail') {
      currentIcon = ShoppingBag
    } else if (item.href === '/dashboard/appointments' && normalizedIndustry === 'health') {
      currentIcon = Stethoscope
    }

    const baseName = override?.name || item.name
    return {
      ...item,
      name: getLocalizedItemName(item.href, baseName),
      badge: override?.badge || item.badge,
      icon: currentIcon,
      priority: industryConfig.priorityHrefs.includes(item.href)
    }
  })

  if (canAccessProSuite) {
    filteredBaseItems.sort((a, b) => {
      if (a.href === '/dashboard') return -1
      if (b.href === '/dashboard') return 1
      const indexA = industryConfig.priorityHrefs.indexOf(a.href)
      const indexB = industryConfig.priorityHrefs.indexOf(b.href)
      const posA = indexA === -1 ? 999 : indexA
      const posB = indexB === -1 ? 999 : indexB
      return posA - posB
    })
  }

  filteredBaseItems.push({
    name: isEn ? 'Settings' : 'Configuración',
    href: '/dashboard/settings',
    icon: UserCircle,
    section: 'cuenta',
    colorClass: 'from-gray-50 to-white border-gray-200',
    iconBgClass: 'bg-gray-800 text-white',
    description: isEn ? 'Account settings & security' : 'Ajustes de cuenta y contraseña'
  })

  const navItems: NavItem[] = isAdmin
    ? [
        {
          name: isEn ? 'Agency Subscribers' : 'Suscriptores de Agencias',
          href: '/dashboard/reseller?view=master',
          icon: Crown,
          badge: 'Master',
          adminOnly: true,
          colorClass: 'from-purple-50 to-white border-purple-200',
          iconBgClass: 'bg-purple-600 text-white',
          description: isEn ? 'Manage quotas, plans, and Agency renewals' : 'Administra cupos, planes y vencimientos de Agencias'
        },
        {
          name: isEn ? 'My Own Agency' : 'Mi Propia Agencia',
          href: '/dashboard/reseller?view=agency',
          icon: Building2,
          badge: isEn ? 'Your Agency' : 'Tu Agencia',
          adminOnly: true,
          colorClass: 'from-indigo-50 to-white border-indigo-200',
          iconBgClass: 'bg-indigo-600 text-white',
          description: isEn ? 'Log in to your Agency account as a subscriber' : 'Entra a tu cuenta de Agencia como un suscriptor más'
        },
        {
          name: isEn ? 'Global Admin & Users' : 'Panel Global & Usuarios',
          href: '/dashboard/admin',
          icon: BarChart3,
          adminOnly: true,
          colorClass: 'from-blue-50 to-white border-blue-200',
          iconBgClass: 'bg-blue-600 text-white',
          description: isEn ? 'Global metrics, users, and transactions' : 'Métricas globales, usuarios y transferencias'
        },
        {
          name: isEn ? 'NFC Card Batches' : 'Lotes Tarjetas NFC',
          href: '/dashboard/admin?tab=nfc-batches',
          icon: CreditCard,
          adminOnly: true,
          colorClass: 'from-emerald-50 to-white border-emerald-200',
          iconBgClass: 'bg-emerald-600 text-white',
          description: isEn ? 'Generation and control of physical NFC cards' : 'Generación y control de tarjetas físicas NFC'
        },
        {
          name: isEn ? 'Master Settings' : 'Configuración Master',
          href: '/dashboard/settings',
          icon: UserCircle,
          colorClass: 'from-gray-50 to-white border-gray-200',
          iconBgClass: 'bg-gray-800 text-white',
          description: isEn ? 'Preferences of your master account' : 'Preferencias de tu cuenta administradora'
        }
      ]
    : isReseller
    ? [
        {
          name: isEn ? 'Agency Clients' : 'Clientes de Mi Agencia',
          href: '/dashboard/reseller?view=agency&tab=clients',
          icon: Users,
          badge: 'Partner',
          colorClass: 'from-indigo-50 to-white border-indigo-200',
          iconBgClass: 'bg-indigo-600 text-white',
          description: isEn ? 'Create client accounts, assign industry and control duration' : 'Da de alta negocios clientes, asigna su giro y controla su mes'
        },
        {
          name: isEn ? 'White-Label Brand & Pricing' : 'Mi Marca Blanca & Precios',
          href: '/dashboard/reseller?view=agency&tab=brand',
          icon: Sparkles,
          badge: 'Marca Blanca',
          colorClass: 'from-purple-50 to-white border-purple-200',
          iconBgClass: 'bg-purple-600 text-white',
          description: isEn ? 'Configure your logo, name, pricing, and gateway links' : 'Configura tu propio Logo, Nombre, Precios y Links de Cobro'
        },
        {
          name: isEn ? 'Partner Subscription' : 'Mi Suscripción Partner',
          href: '/dashboard/billing',
          icon: CreditCard,
          badge: 'Licencia',
          colorClass: 'from-emerald-50 to-white border-emerald-200',
          iconBgClass: 'bg-emerald-600 text-white',
          description: isEn ? 'Status of your Agency license and slot upgrades' : 'Estado de tu licencia de Agencia y ampliación de cupos'
        },
        {
          name: isEn ? 'Account Settings' : 'Configuración de Cuenta',
          href: '/dashboard/settings',
          icon: UserCircle,
          colorClass: 'from-gray-50 to-white border-gray-200',
          iconBgClass: 'bg-gray-800 text-white',
          description: isEn ? 'Access credentials and security settings' : 'Datos de acceso y seguridad de tu cuenta Partner'
        },
        ...(isRealSuperAdmin ? [
          { 
            name: isEn ? 'Return to Master Panel' : 'Volver a Panel Master', 
            href: '/dashboard/reseller?view=master', 
            icon: Crown, 
            badge: 'Admin',
            adminOnly: true, 
            section: 'admin',
            colorClass: 'from-amber-50 to-white border-amber-200',
            iconBgClass: 'bg-amber-500 text-white',
            description: isEn ? 'Return to global control of agency subscribers' : 'Regresar al control global de suscriptores de agencias'
          }
        ] : [])
      ]
    : [
        ...filteredBaseItems,
        ...(isRealSuperAdmin ? [
          { 
            name: isEn ? 'Return to Master Panel' : 'Volver a Panel Master', 
            href: '/dashboard/reseller?view=master', 
            icon: Crown, 
            badge: 'Admin',
            adminOnly: true, 
            section: 'admin',
            colorClass: 'from-amber-50 to-white border-amber-200',
            iconBgClass: 'bg-amber-500 text-white',
            description: isEn ? 'Return to global control of agency subscribers' : 'Regresar al control global de suscriptores de agencias'
          }
        ] : [])
      ]

  const isActive = (href: string) => {
    const cleanHref = href.split('?')[0]
    if (cleanHref === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(cleanHref)
  }

  const isMainGridHome =
    pathname === '/dashboard' || ((isAdmin || isReseller) && pathname === '/dashboard/reseller')

  const activeItem = navItems.find(item => isActive(item.href) && item.href !== '/dashboard')
  const homeUrl = isAdmin
    ? '/dashboard/reseller?view=master'
    : isReseller
    ? '/dashboard/reseller?view=agency'
    : '/dashboard'

  // Estado optimista instantáneo (0ms) al tocar cualquier pestaña o herramienta en móvil
  const [pendingHref, setPendingHref] = useState<string | null>(null)
  useEffect(() => {
    setPendingHref(null)
  }, [pathname])

  const markNavigating = (href: string) => {
    const cleanTarget = href.split('?')[0]
    if (cleanTarget !== pathname) {
      setPendingHref(href)
    }
  }

  const handleNavItemClick = async (item: NavItem) => {
    setIsGridLauncherOpen(false)
    markNavigating(item.href)
    if (isRealSuperAdmin && item.href === '/dashboard/reseller?view=master' && !isAdmin) {
      const { switchAdminAgencyModeAction } = await import('@/app/dashboard/reseller/actions')
      await switchAdminAgencyModeAction(false)
    } else if (isRealSuperAdmin && item.href === '/dashboard/reseller?view=agency' && isAdmin) {
      const { switchAdminAgencyModeAction } = await import('@/app/dashboard/reseller/actions')
      await switchAdminAgencyModeAction(true)
    }
  }

  // Detectar si ya corre como PWA standalone para mostrar u ocultar el botón de instalación en el menú
  const [isRunningStandalone, setIsRunningStandalone] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const check = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    setIsRunningStandalone(check())
    const onInstalled = () => setIsRunningStandalone(true)
    window.addEventListener('appinstalled', onInstalled)
    window.addEventListener('omnitag-pwa-installed', onInstalled)
    return () => {
      window.removeEventListener('appinstalled', onInstalled)
      window.removeEventListener('omnitag-pwa-installed', onInstalled)
    }
  }, [])

  // Mapeo de iconos para la barra inferior móvil nativa (Bottom Tab Bar)
  const resolveBottomIcon = (iconKey: string) => {
    switch (iconKey) {
      case 'home': return Home
      case 'menu': return UtensilsCrossed
      case 'star': return Star
      case 'scissors': return Scissors
      case 'stethoscope': return Stethoscope
      case 'vcard': return UserCircle
      case 'leads': return Users
      case 'gift': return Gift
      case 'loyalty': return Sparkles
      case 'ruleta': return Disc
      case 'analytics': return BarChart3
      case 'shop': return ShoppingBag
      default: return Home
    }
  }

  const mobileBottomTabs: { name: string; href: string; icon: any }[] = isAdmin
    ? [
        { name: isEn ? 'Agencies' : 'Agencias', href: '/dashboard/reseller?view=master', icon: Crown },
        { name: isEn ? 'Users' : 'Usuarios', href: '/dashboard/admin', icon: BarChart3 },
        { name: isEn ? 'NFC' : 'Lotes NFC', href: '/dashboard/admin?tab=nfc-batches', icon: CreditCard },
        { name: isEn ? 'Settings' : 'Ajustes', href: '/dashboard/settings', icon: UserCircle },
      ]
    : isReseller
    ? [
        { name: isEn ? 'Clients' : 'Clientes', href: '/dashboard/reseller?view=agency&tab=clients', icon: Users },
        { name: isEn ? 'Brand' : 'Marca', href: '/dashboard/reseller?view=agency&tab=brand', icon: Sparkles },
        { name: isEn ? 'License' : 'Licencia', href: '/dashboard/billing', icon: CreditCard },
        { name: isEn ? 'Settings' : 'Ajustes', href: '/dashboard/settings', icon: UserCircle },
      ]
    : canAccessProSuite
    ? industryConfig.bottomBar.slice(0, 4).map((b) => ({
        name:
          isEn
            ? b.href === '/dashboard'
              ? 'Home'
              : b.href === '/dashboard/vcard'
              ? 'vCard'
              : b.href === '/dashboard/devices'
              ? 'Reviews'
              : b.href === '/dashboard/leads'
              ? 'Contacts'
              : b.href === '/dashboard/menus'
              ? normalizedIndustry === 'retail' ? 'Catalog' : 'Menu'
              : b.href === '/dashboard/appointments'
              ? 'Bookings'
              : b.href === '/dashboard/loyalty'
              ? 'Loyalty'
              : b.href === '/dashboard/patients'
              ? 'Patients'
              : b.name
            : b.name,
        href: b.href,
        icon: resolveBottomIcon(b.icon),
      }))
    : hasNfc
    ? [
        { name: isEn ? 'Home' : 'Inicio', href: '/dashboard', icon: Home },
        { name: 'Mi vCard', href: '/dashboard/vcard', icon: UserCircle },
        { name: isEn ? 'Reviews' : 'Reseñas', href: '/dashboard/devices', icon: Star },
        { name: isEn ? 'Contacts' : 'Contactos', href: '/dashboard/leads', icon: Users },
      ]
    : hasPlate
    ? [
        { name: isEn ? 'Home' : 'Inicio', href: '/dashboard', icon: Home },
        { name: isEn ? 'Reviews' : 'Reseñas', href: '/dashboard/devices', icon: Star },
        { name: isEn ? 'Feedback' : 'Quejas', href: '/dashboard/feedback', icon: MessageSquareWarning },
        { name: isEn ? 'Metrics' : 'Métricas', href: '/dashboard/analytics', icon: BarChart3 },
      ]
    : [
        { name: isEn ? 'Home' : 'Inicio', href: '/dashboard', icon: Home },
        { name: isEn ? 'Metrics' : 'Métricas', href: '/dashboard/analytics', icon: BarChart3 },
        { name: isEn ? 'Plan' : 'Plan', href: '/dashboard/billing', icon: CreditCard },
        { name: isEn ? 'Settings' : 'Ajustes', href: '/dashboard/settings', icon: UserCircle },
      ]

  // Prefetch automático de las pestañas principales móviles para transición instantánea
  useEffect(() => {
    for (const tab of mobileBottomTabs) {
      try {
        router.prefetch(tab.href)
      } catch {
        // Ignorar en modo offline
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  return (
    <>
      {/* 1. BARRA SUPERIOR MOBILE-FIRST CON SOPORTE SAFE-AREA (NOTCH / DYNAMIC ISLAND) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-2xs pt-safe relative">
        {pendingHref && (
          <div className="absolute bottom-0 inset-x-0 h-0.5 bg-linear-to-r from-purple-600 via-indigo-500 to-amber-500 animate-pulse" />
        )}
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          {/* Izquierda: En móvil dentro de subpágina prioriza navegación limpia; en inicio muestra marca */}
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 flex-1">
            {!isMainGridHome && (
              <Link
                href={homeUrl}
                className="sm:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gray-100 active:bg-gray-200 text-gray-900 transition shrink-0"
                aria-label={isEn ? 'Back to Menu' : 'Volver al Menú'}
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
            )}

            <Link
              href={homeUrl}
              className={`flex items-center gap-2 min-w-0 group ${!isMainGridHome ? 'hidden sm:flex shrink-0' : 'flex'}`}
            >
              {brandLogo.startsWith('/') ? (
                <Image
                  src={brandLogo}
                  alt={brandName}
                  width={32}
                  height={32}
                  className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 object-contain transition group-hover:scale-105"
                  priority
                />
              ) : (
                <img
                  src={brandLogo}
                  alt={brandName}
                  className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 object-contain rounded"
                />
              )}
              <span className="text-base sm:text-xl font-black tracking-tight text-gray-950 truncate max-w-[150px] sm:max-w-none">
                {brandName}
              </span>
            </Link>

            {!isMainGridHome && (
              <>
                <span className="text-gray-300 hidden sm:inline">/</span>
                <Link
                  href={homeUrl}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold text-xs transition shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Back to Menu' : 'Volver al Menú'}</span>
                </Link>
                {activeItem && (
                  <span className="sm:hidden font-extrabold text-sm text-gray-950 truncate">
                    {activeItem.name}
                  </span>
                )}
              </>
            )}

            {activeItem && !isMainGridHome && (
              <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-extrabold text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200 truncate">
                {activeItem.name}
              </span>
            )}
          </div>

          {/* Derecha: Acciones compactas en móvil y completas en escritorio */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSelector variant="pill" className="hidden sm:inline-flex" />

            {!isRunningStandalone && (
              <button
                type="button"
                onClick={triggerPwaInstallModal}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold text-xs transition cursor-pointer"
                title={isEn ? 'Install Mobile App' : 'Instalar App en tu Teléfono'}
              >
                <Download className="w-3.5 h-3.5 text-purple-600" />
                <span className="hidden lg:inline">{isEn ? 'Install App' : 'Instalar App'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsGridLauncherOpen(true)}
              className="hidden md:inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm transition shadow-xs cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>{dict.dashboardNav.toolsMenu}</span>
            </button>

            <NotificationBell userId={userId} position="topbar" />

            {externalWebUrl && (
              <Link
                href={externalWebUrl}
                className="hidden sm:inline-flex p-2 text-gray-500 hover:text-gray-900 rounded-xl hover:bg-gray-100 transition"
                title={isEn ? "Go to public website" : "Ir a la página web pública"}
              >
                <Globe className="w-4 h-4" />
              </Link>
            )}

            <form action={logout} className="hidden sm:block">
              <button
                type="submit"
                className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition cursor-pointer"
                title={isEn ? "Log Out" : "Cerrar Sesión"}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* 2. BARRA DE NAVEGACIÓN INFERIOR NATIVA PARA MÓVILES (ESTILO APP IOS / ANDROID) */}
      <nav
        aria-label={isEn ? 'Mobile navigation' : 'Navegación móvil'}
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-gray-200/90 pb-safe shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
      >
        <div className="grid grid-cols-5 items-center px-1.5 h-15">
          {mobileBottomTabs.map((tab) => {
            const Icon = tab.icon
            const active =
              !isGridLauncherOpen &&
              (pendingHref ? pendingHref === tab.href : isActive(tab.href))
            return (
              <Link
                key={tab.href}
                href={tab.href}
                prefetch={true}
                onClick={() => {
                  setIsGridLauncherOpen(false)
                  markNavigating(tab.href)
                }}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors ${
                  active ? 'text-purple-700' : 'text-gray-500 active:text-gray-900'
                }`}
              >
                <span
                  className={`flex items-center justify-center w-10 h-7 rounded-full transition-all ${
                    active ? 'bg-purple-100 text-purple-700 scale-105' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 2} />
                </span>
                <span className={`text-[10px] leading-tight truncate max-w-[64px] ${active ? 'font-extrabold' : 'font-semibold'}`}>
                  {tab.name}
                </span>
              </Link>
            )
          })}

          {/* 5to Tab: Botón "Más / Menú" que despliega el Bottom-Sheet con todas las herramientas */}
          <button
            type="button"
            onClick={() => setIsGridLauncherOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors cursor-pointer ${
              isGridLauncherOpen ? 'text-purple-700' : 'text-gray-500 active:text-gray-900'
            }`}
          >
            <span
              className={`flex items-center justify-center w-10 h-7 rounded-full transition-all ${
                isGridLauncherOpen ? 'bg-purple-600 text-white scale-105' : ''
              }`}
            >
              <LayoutGrid className="w-5 h-5" strokeWidth={isGridLauncherOpen ? 2.4 : 2} />
            </span>
            <span className={`text-[10px] leading-tight ${isGridLauncherOpen ? 'font-extrabold' : 'font-semibold'}`}>
              {isEn ? 'Menu' : 'Menú'}
            </span>
          </button>
        </div>
      </nav>

      {/* 3. BOTTOM-SHEET EN MÓVIL / MODAL EN ESCRITORIO (APP LAUNCHER) */}
      {isGridLauncherOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6">
          {/* Fondo desenfocado */}
          <div
            className="fixed inset-0 bg-gray-950/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsGridLauncherOpen(false)}
          />

          {/* Contenedor: Bottom-Sheet en móvil, Modal centrado en escritorio */}
          <div className="relative z-10 w-full max-w-4xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-gray-200 overflow-hidden max-h-[86dvh] flex flex-col animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
            {/* Indicador táctil superior en móvil */}
            <div className="pt-2.5 pb-1 sm:hidden bg-gray-50/70 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-gray-300" />
            </div>

            {/* Cabecera del Launcher */}
            <div className="px-4 sm:px-8 py-3.5 sm:py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/70 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-xs shrink-0">
                  <LayoutGrid className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-lg font-black text-gray-950 truncate">
                    {isAdmin ? (isEn ? 'Master Administration Menu' : 'Menú Master de Administración') : (isEn ? `Tools Menu • ${brandName}` : `Menú de Herramientas • ${brandName}`)}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-gray-500 truncate">
                    {isEn ? 'Tap any tool to open it immediately' : 'Toca cualquier herramienta para abrirla al instante'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsGridLauncherOpen(false)}
                className="p-2 rounded-xl bg-white border border-gray-200 text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cuadrícula Responsiva de Iconos y Nombres */}
            <div className="p-4 sm:p-8 overflow-y-auto flex-1 overscroll-contain">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-4">
                {navItems.map((item) => {
                  const Icon = item.icon
                  const active = isActive(item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => handleNavItemClick(item)}
                      className={`group relative rounded-2xl p-3.5 sm:p-4 border bg-gradient-to-b transition-all duration-150 flex flex-col justify-between text-left active:scale-[0.98] sm:hover:-translate-y-0.5 sm:hover:shadow-md ${
                        active
                          ? 'ring-2 ring-purple-600 border-purple-600 from-purple-50/90 to-white shadow-sm'
                          : item.colorClass || 'from-gray-50/60 to-white border-gray-200/90 hover:border-gray-300'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-1.5">
                          <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shadow-xs transition-transform group-hover:scale-105 ${
                            item.iconBgClass || 'bg-gray-900 text-white'
                          }`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          {item.badge && (
                            <span className="text-[9px] sm:text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-white/90 border border-gray-200 text-gray-800">
                              {item.badge}
                            </span>
                          )}
                        </div>

                        <div>
                          <h3 className="font-black text-xs sm:text-sm text-gray-950 leading-snug group-hover:text-purple-700 transition">
                            {item.name}
                          </h3>
                          {item.description && (
                            <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-2 leading-relaxed">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="pt-2.5 mt-2 flex items-center justify-between text-[11px] font-bold text-gray-500 group-hover:text-purple-700">
                        <span>{active ? (isEn ? 'Active' : 'Activo') : (isEn ? 'Open' : 'Abrir')}</span>
                        <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>

            {/* Pie del Launcher con Instalar App, Idioma y Cerrar Sesión */}
            <div className="px-4 sm:px-8 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] bg-gray-50 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              <div className="text-xs text-gray-600 font-medium flex items-center gap-2">
                <span className="hidden sm:inline">{dict.common.language}:</span>
                <LanguageSelector variant="pill" />
                {!isRunningStandalone && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsGridLauncherOpen(false)
                      triggerPwaInstallModal()
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-3 py-1.5 rounded-xl transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Install App' : 'Instalar App'}</span>
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                {externalWebUrl && (
                  <Link
                    href={externalWebUrl}
                    onClick={() => setIsGridLauncherOpen(false)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-gray-950 px-3 py-1.5 rounded-xl hover:bg-gray-200/60 transition"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Web' : 'Ver Web'}</span>
                  </Link>
                )}
                <form action={logout}>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-xl transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Log Out' : 'Salir'}</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
