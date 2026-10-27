import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiFetch } from '../lib/api/client'
import type { SearchSuggestions } from '../features/shop/types/catalog'

const MIN_CHARS = 2
const DEBOUNCE_MS = 250

const EMPTY: SearchSuggestions = { articles: [], categories: [] }

/** Header search suggestions from `GET /api/catalog/suggest?q=`. */
export function useSearchSuggestions(query: string) {
  const { i18n } = useTranslation()
  const lang = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [result, setResult] = useState<{ query: string; data: SearchSuggestions }>({ query: '', data: EMPTY })
  const q = query.trim()

  useEffect(() => {
    if (q.length < MIN_CHARS) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        const res = await apiFetch(`/api/catalog/suggest?q=${encodeURIComponent(q)}`, {
          headers: { 'Accept-Language': lang },
        })
        if (cancelled) return
        if (!res.ok) {
          setResult({ query: q, data: EMPTY })
          return
        }
        const body = (await res.json()) as SearchSuggestions
        setResult({
          query: q,
          data: {
            articles: body.articles ?? [],
            categories: body.categories ?? [],
          },
        })
      })()
    }, DEBOUNCE_MS)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [q, lang])

  const suggestions = q.length >= MIN_CHARS && result.query === q ? result.data : EMPTY
  return { suggestions, ready: q.length >= MIN_CHARS && result.query === q }
}
