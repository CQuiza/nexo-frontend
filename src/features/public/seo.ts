import { useEffect } from 'react'
import { brandDocumentTitle } from './brand'

function upsertMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }
  element.setAttribute('content', content)
}

export function useSeo({
  title,
  tabTitle,
  description,
  jsonLd,
  canonical,
}: {
  title: string
  /** Título de la pestaña; si se omite se usa `title`. */
  tabTitle?: string
  description: string
  jsonLd?: Record<string, unknown>
  canonical?: string
}) {
  useEffect(() => {
    document.title = brandDocumentTitle(tabTitle ?? title)
    upsertMeta('name', 'description', description)
    upsertMeta('property', 'og:title', title)
    upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:type', 'website')
    if (canonical) {
      let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
      if (!link) {
        link = document.createElement('link')
        link.rel = 'canonical'
        document.head.appendChild(link)
      }
      link.href = canonical
    }
    let script: HTMLScriptElement | null = null
    if (jsonLd) {
      script = document.createElement('script')
      script.type = 'application/ld+json'
      script.text = JSON.stringify(jsonLd)
      script.dataset.nexoSeo = 'true'
      document.head.appendChild(script)
    }
    return () => {
      if (script) script.remove()
    }
  }, [title, tabTitle, description, canonical, jsonLd])
}
