/**
 * Etiqueta de la pestaña según el host.
 *
 * - Dominio raíz o `www`: NEXO.
 * - Subdominio de tenant (`acme.nexo.example.org`): el slug (`acme`).
 * - Host desconocido (IP, localhost de desarrollo): NEXO.
 */
export function tabBrandFromHost(host: string, rootDomain: string): string {
  const normalizedHost = host.trim().toLowerCase().replace(/\.$/, '')
  const root = rootDomain.trim().toLowerCase().replace(/\.$/, '')

  if (!root || normalizedHost === root || normalizedHost === `www.${root}`) {
    return 'NEXO'
  }

  if (normalizedHost.endsWith(`.${root}`)) {
    const subdomain = normalizedHost.slice(0, -(root.length + 1))
    if (subdomain && !subdomain.includes('.')) return subdomain
  }

  return 'NEXO'
}

export function publicTabBrand(): string {
  if (typeof window === 'undefined') return 'NEXO'
  return tabBrandFromHost(
    window.location.hostname,
    import.meta.env.VITE_PUBLIC_ROOT_DOMAIN ?? '',
  )
}

export function brandDocumentTitle(page: string, brand = publicTabBrand()): string {
  const clean = page.trim()
  return clean && clean !== brand ? `${clean} · ${brand}` : brand
}
