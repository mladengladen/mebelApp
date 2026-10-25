import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiFetch } from '../../../../lib/api/client'
import type { CategoryDto, FilterOptionsDto } from '../../types/catalog'

const NO_OPTIONS: FilterOptionsDto = { colors: [], sizes: [], angles: [] }

/** Category tree and the color / size / angle filter values, in the current language. */
export function useCatalogOptions() {
  const { i18n } = useTranslation()
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [options, setOptions] = useState<FilterOptionsDto>(NO_OPTIONS)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const headers = { 'Accept-Language': i18n.language.startsWith('mk') ? 'mk' : 'en' }
      const [c, f] = await Promise.all([apiFetch('/api/categories', { headers }), apiFetch('/api/filter-options', { headers })])
      if (cancelled) return
      if (c.ok) {
        const data = await c.json()
        if (!cancelled) setCategories(data)
      }
      if (f.ok) {
        const data = await f.json()
        if (!cancelled) setOptions({ colors: data.colors ?? [], sizes: data.sizes ?? [], angles: data.angles ?? [] })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [i18n.language])

  return { categories, options }
}
