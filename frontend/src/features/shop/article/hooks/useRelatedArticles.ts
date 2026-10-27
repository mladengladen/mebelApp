import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiFetch } from '../../../../lib/api/client'
import type { ArticleCardDto } from '../../types/catalog'

const SHOWN = 4

/** A few other articles from the same category (newest first), excluding the current one. */
export function useRelatedArticles(categorySlug: string, excludeId: number) {
  const { i18n } = useTranslation()
  const [items, setItems] = useState<ArticleCardDto[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      const qs = new URLSearchParams({ page: '1', pageSize: String(SHOWN + 1), sort: 'newest', category: categorySlug })
      const res = await apiFetch(`/api/articles?${qs}`, {
        headers: { 'Accept-Language': i18n.language.startsWith('mk') ? 'mk' : 'en' },
      })
      if (cancelled) return
      if (res.ok) {
        const data = await res.json()
        if (cancelled) return
        setItems(((data.items ?? []) as ArticleCardDto[]).filter((a) => a.id !== excludeId).slice(0, SHOWN))
      }
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [categorySlug, excludeId, i18n.language])

  return { items, loading }
}
