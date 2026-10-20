import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

function siteOrigin(): string {
  const fromEnv = (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined)?.trim()
  if (fromEnv) return fromEnv.replace(/\/$/, '')
  if (typeof window !== 'undefined') return window.location.origin
  return ''
}

/** Canonical path without query/hash (filters/sort must not create duplicate URLs). */
function canonicalHref(pathname: string): string {
  const origin = siteOrigin()
  const path = pathname.startsWith('/') ? pathname : `/${pathname}`
  const normalized = path === '/' ? '/' : path.replace(/\/$/, '')
  return `${origin}${normalized}`
}

export function Seo({
  title,
  description,
  jsonLd,
  path,
}: {
  title: string
  description?: string
  jsonLd?: Record<string, unknown> | null
  /** Override path for canonical; defaults to current location pathname. */
  path?: string
}) {
  const location = useLocation()
  const canonicalPath = path ?? location.pathname

  useEffect(() => {
    document.title = title
    let meta = document.querySelector('meta[name="description"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'description')
      document.head.appendChild(meta)
    }
    if (description) meta.setAttribute('content', description)

    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
    if (!link) {
      link = document.createElement('link')
      link.setAttribute('rel', 'canonical')
      document.head.appendChild(link)
    }
    const href = canonicalHref(canonicalPath)
    if (href) link.setAttribute('href', href)

    const existing = document.getElementById('mebel-jsonld')
    if (existing) existing.remove()
    if (jsonLd) {
      const script = document.createElement('script')
      script.id = 'mebel-jsonld'
      script.type = 'application/ld+json'
      script.text = JSON.stringify(jsonLd)
      document.head.appendChild(script)
    }

    return () => {
      const s = document.getElementById('mebel-jsonld')
      if (s) s.remove()
    }
  }, [title, description, jsonLd, canonicalPath])

  return null
}
