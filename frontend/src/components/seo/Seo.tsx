import { useEffect } from 'react'

export function Seo({
  title,
  description,
  jsonLd,
}: {
  title: string
  description?: string
  jsonLd?: Record<string, unknown> | null
}) {
  useEffect(() => {
    document.title = title
    let meta = document.querySelector('meta[name="description"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'description')
      document.head.appendChild(meta)
    }
    if (description) meta.setAttribute('content', description)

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
  }, [title, description, jsonLd])

  return null
}
