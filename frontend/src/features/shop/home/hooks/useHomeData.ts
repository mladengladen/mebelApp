import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiFetch } from '../../../../lib/api/client'
import type { ArticleCardDto, CategoryDto } from '../../types/catalog'

export type BannerDto = { promotionId: number; name: string; imageUrl: string | null; articleSlug: string | null }

/** Newest articles, the category tree, and the promotion banners for the home page. */
export function useHomeData() {
  const { i18n } = useTranslation()
  const [articles, setArticles] = useState<ArticleCardDto[]>([])
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [banners, setBanners] = useState<BannerDto[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      const headers = { 'Accept-Language': i18n.language.startsWith('mk') ? 'mk' : 'en' }
      const [a, c, b] = await Promise.all([
        apiFetch('/api/articles?page=1&pageSize=20&sort=newest', { headers }),
        apiFetch('/api/categories', { headers }),
        apiFetch('/api/promotions/banners', { headers }),
      ])
      if (cancelled) return
      if (a.ok) {
        const data = await a.json()
        if (!cancelled) setArticles(data.items ?? [])
      }
      if (c.ok) {
        const data = await c.json()
        if (!cancelled) setCategories(data)
      }
      if (b.ok) {
        const data = await b.json()
        if (!cancelled) setBanners(data)
      }
      if (!cancelled) setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [i18n.language])

  return { articles, categories, banners, loading }
}
