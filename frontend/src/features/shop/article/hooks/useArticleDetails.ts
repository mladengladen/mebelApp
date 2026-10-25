import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiFetch } from '../../../../lib/api/client'
import type { ArticleDetailsDto } from '../../types/catalog'

/** Article details (with variants and server prices) for a slug, in the current language. */
export function useArticleDetails(slug: string) {
  const { i18n } = useTranslation()
  const [article, setArticle] = useState<ArticleDetailsDto | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      const res = await apiFetch(`/api/articles/${slug}`, {
        headers: { 'Accept-Language': i18n.language.startsWith('mk') ? 'mk' : 'en' },
      })
      if (cancelled) return
      if (res.ok) {
        const data = (await res.json()) as ArticleDetailsDto
        if (!cancelled) setArticle(data)
      } else {
        setArticle(null)
      }
      if (!cancelled) setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [slug, i18n.language])

  return { article, loading }
}
