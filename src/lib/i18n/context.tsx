'use client'

import React from 'react'
import { Locale } from './config'
import { getDictionary, Dictionary } from './dictionaries'
import { LocaleProvider, useLocale } from './locale-context'

export interface I18nContextType {
  locale: Locale
  setLocale: (newLocale: Locale) => void
  dict: Dictionary
  t: (path: string, fallback?: string) => string
}

export function I18nProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale
  children: React.ReactNode
}) {
  return <LocaleProvider initialLocale={initialLocale}>{children}</LocaleProvider>
}

export function useTranslation(): I18nContextType {
  const { locale, setLocale } = useLocale()
  const dict = getDictionary(locale)

  const t = (path: string, fallback?: string): string => {
    const keys = path.split('.')
    let current: any = dict
    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key]
      } else {
        return fallback || path
      }
    }
    return typeof current === 'string' ? current : fallback || path
  }

  return { locale, setLocale, dict, t }
}

export { useLocale }
