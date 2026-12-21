import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";
import { getPartnerBrandById } from "@/lib/whitelabel";
import { LocaleProvider } from "@/lib/i18n/locale-context";
import { Locale, DEFAULT_LOCALE } from "@/lib/i18n/config";
import PwaServiceWorkerRegister from "@/components/PwaServiceWorkerRegister";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers();
  const partnerId = headersList.get("x-partner-id");
  const isAgencyPortal = headersList.get("x-agency-portal") === "true";
  const customDomain = headersList.get("x-custom-domain");
  const locale = (headersList.get("x-locale") as Locale) || DEFAULT_LOCALE;
  const isEn = locale === "en";
  const partnerBrand = partnerId ? await getPartnerBrandById(partnerId) : null;

  const isWhiteLabelHost = Boolean(partnerBrand || isAgencyPortal || customDomain);
  const brandTitle = partnerBrand?.brand_name || (isAgencyPortal ? (isEn ? "Access Portal" : "Portal de Acceso") : "OmniTag");
  const baseUrl = customDomain
    ? `https://${customDomain}`
    : isAgencyPortal
    ? "https://app.omnitag.site"
    : "https://www.omnitag.site";

  const defaultTitle = isEn
    ? "OmniTag - Cloud SaaS Platform for Digital Marketing & Customer Loyalty"
    : "OmniTag - Plataforma SaaS de Marketing y Fidelización Digital";

  const defaultDescription = isEn
    ? "Cloud SaaS software for interactive digital menus, 24/7 appointment booking, discount coupons, and smart Google Maps review filtering."
    : "Software SaaS en la nube para menús digitales interactivos, agendas de citas, cupones y captación inteligente de reseñas en Google.";

  return {
    metadataBase: new URL(baseUrl),
    title: isWhiteLabelHost
      ? {
          default: brandTitle,
          template: `%s | ${brandTitle}`,
        }
      : {
          default: defaultTitle,
          template: `%s | OmniTag`,
        },
    description: isWhiteLabelHost
      ? isEn ? `Digital platform by ${brandTitle}.` : `Plataforma digital de ${brandTitle}.`
      : defaultDescription,
    openGraph: {
      title: isWhiteLabelHost ? brandTitle : defaultTitle,
      description: isWhiteLabelHost
        ? isEn ? `Digital platform by ${brandTitle}.` : `Plataforma digital de ${brandTitle}.`
        : defaultDescription,
      url: baseUrl,
      siteName: brandTitle,
      locale: isEn ? "en_US" : "es_ES",
      type: "website",
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: brandTitle,
      startupImage: [
        {
          url: "/splash/apple-splash-1320x2868.png",
          media: "(device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-1206x2622.png",
          media: "(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-1290x2796.png",
          media: "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-1179x2556.png",
          media: "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-1284x2778.png",
          media: "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-1170x2532.png",
          media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-1125x2436.png",
          media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-1242x2688.png",
          media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-828x1792.png",
          media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-1242x2208.png",
          media: "(device-width: 414px) and (device-height: 736px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-750x1334.png",
          media: "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-640x1136.png",
          media: "(device-width: 320px) and (device-height: 568px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-2048x2732.png",
          media: "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-1668x2388.png",
          media: "(device-width: 834px) and (device-height: 1194px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-1640x2360.png",
          media: "(device-width: 820px) and (device-height: 1180px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-1620x2160.png",
          media: "(device-width: 810px) and (device-height: 1080px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
        },
        {
          url: "/splash/apple-splash-1536x2048.png",
          media: "(device-width: 768px) and (device-height: 1024px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
        },
      ],
    },
    other: {
      "apple-mobile-web-app-capable": "yes",
    },
    formatDetection: {
      telephone: false,
    },
    icons: {
      icon: [
        { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
        { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
        { url: "/icon.png", type: "image/png" },
        { url: "/favicon.ico" },
      ],
      apple: [
        { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
        { url: "/apple-icon.png", type: "image/png" },
      ],
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headersList = await headers();
  const locale = (headersList.get("x-locale") as Locale) || DEFAULT_LOCALE;

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col bg-white text-gray-900 selection:bg-black selection:text-white overflow-x-hidden">
        <PwaServiceWorkerRegister />
        <LocaleProvider initialLocale={locale}>
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
