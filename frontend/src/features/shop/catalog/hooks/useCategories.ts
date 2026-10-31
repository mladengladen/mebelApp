import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiFetch } from '../../../../lib/api/client'
import type { CategoryDto } from '../../types/catalog'

// One fetch per language per page load: the menu reopens instantly.
const cache = new Map<string, CategoryDto[]>()

/** The category tree in the current language, for the categories menu. */
export function useCategories() {
  const { i18n } = useTranslation()
  const lang = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [loaded, setLoaded] = useState<{ lang: string; categories: CategoryDto[] } | null>(null)

  useEffect(() => {
    if (cache.has(lang)) return
    let cancelled = false
    void (async () => {
      const res = await apiFetch('/api/categories', { headers: { 'Accept-Language': lang } })
      if (!res.ok || cancelled) return
      const data = (await res.json()) as CategoryDto[]
      cache.set(lang, data)
      if (!cancelled) setLoaded({ lang, categories: data })
    })()
    return () => {
      cancelled = true
    }
  }, [lang])

  const categories = cache.get(lang) ?? (loaded?.lang === lang ? loaded.categories : null)
  return { categories: categories ?? [], loading: categories == null }
}
