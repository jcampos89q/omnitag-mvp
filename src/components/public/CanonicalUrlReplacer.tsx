'use client'

import { useEffect } from 'react'

/**
 * Actualiza silenciosamente la barra de direcciones al slug canónico de la vCard (/v/...)
 * cuando se renderiza directamente desde una tarjeta física NFC (/t/...) o placa (/r/...),
 * ahorrando un salto HTTP 307 completo en redes móviles sin perder la URL limpia para compartir.
 */
export default function CanonicalUrlReplacer({ targetPath }: { targetPath: string }) {
  useEffect(() => {
    if (typeof window !== 'undefined' && targetPath && window.location.pathname !== targetPath) {
      window.history.replaceState(window.history.state, '', targetPath)
    }
  }, [targetPath])

  return null
}
