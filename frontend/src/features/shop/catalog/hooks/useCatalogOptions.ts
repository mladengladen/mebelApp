import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiFetch } from '../../../../lib/api/client'
import type { CategoryDto, FilterOptionsDto, RangeDto } from '../../types/catalog'

const NO_RANGE: RangeDto = { min: null, max: null }
const NO_OPTIONS: FilterOptionsDto = {
  colors: [],
  width: NO_RANGE,
  height: NO_RANGE,
  depth: NO_RANGE,
  price: NO_RANGE,
  hasInStock: false,
}

type ApiFilterOptions = {
  colors?: { id: number; name: string; hexCode?: string | null }[]
  priceMin?: number | null
  priceMax?: number | null
  widthMin?: number | null
  widthMax?: number | null
  heightMin?: number | null
  heightMax?: number | null
  depthMin?: number | null
  depthMax?: number | null
  hasInStock?: boolean
  // Mock / older nested shape
  width?: RangeDto
  height?: RangeDto
  depth?: RangeDto
  price?: RangeDto
}

function pair(min: number | null | undefined, max: number | null | undefined, nested?: RangeDto): RangeDto {
  if (nested) return { min: nested.min ?? null, max: nested.max ?? null }
  return { min: min ?? null, max: max ?? null }
}

/**
 * Category tree plus the filter values (colors and dimension / price ranges) for the current
 * category scope (empty = the whole shop), in the current language.
 */
export function useCatalogOptions(category: string) {
  const { i18n } = useTranslation()
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [options, setOptions] = useState<FilterOptionsDto>(NO_OPTIONS)
  const lang = i18n.language.startsWith('mk') ? 'mk' : 'en'

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const res = await apiFetch('/api/categories', { headers: { 'Accept-Language': lang } })
      if (!res.ok || cancelled) return
      const data = await res.json()
      if (!cancelled) setCategories(data)
    })()
    return () => {
      cancelled = true
    }
  }, [lang])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const qs = category ? `?categorySlug=${encodeURIComponent(category)}` : ''
      const res = await apiFetch(`/api/filter-options${qs}`, { headers: { 'Accept-Language': lang } })
      if (!res.ok || cancelled) return
      const data = (await res.json()) as ApiFilterOptions
      if (cancelled) return
      setOptions({
        colors: data.colors ?? [],
        width: pair(data.widthMin, data.widthMax, data.width),
        height: pair(data.heightMin, data.heightMax, data.height),
        depth: pair(data.depthMin, data.depthMax, data.depth),
        price: pair(data.priceMin, data.priceMax, data.price),
        hasInStock: Boolean(data.hasInStock),
      })
    })()
    return () => {
      cancelled = true
    }
  }, [lang, category])

  return { categories, options }
}
