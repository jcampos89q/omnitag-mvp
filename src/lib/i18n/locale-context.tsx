'use client'

import React, { createContext, useContext, useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Locale, DEFAULT_LOCALE, LOCALE_COOKIE_NAME, LOCALES } from './config'

interface LocaleContextType {
  locale: Locale
  setLocale: (newLocale: Locale) => void
}

const LocaleContext = createContext<LocaleContextType | null>(null)

/**
 * Proveedor ultraligero (~1 KB) sin diccionarios embebidos para RootLayout.
 * Evita descargar 80 KB de traducciones en páginas públicas escaneadas por NFC (/v, /t, /r).
 */
export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale
  children: React.ReactNode
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale || DEFAULT_LOCALE)
  const router = useRouter()
  const [, startTransition] = useTransition()

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale
    }
  }, [locale])

  const setLocale = (newLocale: Locale) => {
    if (!LOCALES.includes(newLocale) || newLocale === locale) return

    setLocaleState(newLocale)

    if (typeof document !== 'undefined') {
      document.cookie = `${LOCALE_COOKIE_NAME}=${newLocale}; path=/; max-age=31536000; SameSite=Lax`
      document.documentElement.lang = newLocale
    }

    startTransition(() => {
      router.refresh()
    })
  }

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </LocaleContext.Provider>
  )
}

export function useLocale(): LocaleContextType {
  const context = useContext(LocaleContext)
  if (!context) {
    return {
      locale: DEFAULT_LOCALE,
      setLocale: () => {},
    }
  }
  return context
}
