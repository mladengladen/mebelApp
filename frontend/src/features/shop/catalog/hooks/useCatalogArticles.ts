import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiFetch } from '../../../../lib/api/client'
import type { ArticleCardDto } from '../../types/catalog'
import type { CatalogFilters } from './useCatalogQuery'

const PAGE_SIZE = 24

type Query = { page: number; sort: string; category: string; search: string; filters: CatalogFilters }

/** One page of catalog cards for the current URL query. */
export function useCatalogArticles({ page, sort, category, search, filters }: Query) {
  const { i18n } = useTranslation()
  const [items, setItems] = useState<ArticleCardDto[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const { minPrice, maxPrice, inStock, colorIds, minWidth, maxWidth, minHeight, maxHeight, minDepth, maxDepth } = filters

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      const qs = new URLSearchParams()
      qs.set('page', String(page))
      qs.set('pageSize', String(PAGE_SIZE))
      qs.set('sort', sort)
      if (category) qs.set('category', category)
      if (search) qs.set('search', search)
      if (minPrice) qs.set('minPrice', minPrice)
      if (maxPrice) qs.set('maxPrice', maxPrice)
      if (inStock) qs.set('inStock', 'true')
      colorIds.forEach((id) => qs.append('colorIds', String(id)))
      // Dimension ranges are in cm; the API filters on the variants' width / height / depth.
      const ranges = { minWidth, maxWidth, minHeight, maxHeight, minDepth, maxDepth }
      Object.entries(ranges).forEach(([key, value]) => {
        if (value) qs.set(key, value)
      })

      const res = await apiFetch(`/api/articles?${qs}`, {
        headers: { 'Accept-Language': i18n.language.startsWith('mk') ? 'mk' : 'en' },
      })
      if (cancelled) return
      if (res.ok) {
        const data = await res.json()
        if (cancelled) return
        setItems(data.items ?? [])
        setTotalPages(data.totalPages ?? 0)
        setTotalCount(data.totalCount ?? 0)
      }
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [page, sort, category, search, minPrice, maxPrice, inStock, colorIds, minWidth, maxWidth, minHeight, maxHeight, minDepth, maxDepth, i18n.language])

  return { items, totalPages, totalCount, loading }
}
