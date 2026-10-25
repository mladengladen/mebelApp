import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

export type CatalogFilters = {
  minPrice: string
  maxPrice: string
  inStock: boolean
  colorIds: number[]
  sizeIds: number[]
  angleIds: number[]
}

export const EMPTY_FILTERS: CatalogFilters = { minPrice: '', maxPrice: '', inStock: false, colorIds: [], sizeIds: [], angleIds: [] }

const ids = (value: string | null) => (value ?? '').split(',').filter(Boolean).map(Number)

/** Catalog state lives in the URL (page, sort, category, search, filters) so it can be shared and restored. */
export function useCatalogQuery() {
  const [params, setParams] = useSearchParams()

  const page = Number(params.get('page') ?? '1') || 1
  const sort = params.get('sort') ?? 'newest'
  const category = params.get('category') ?? ''
  const search = params.get('search') ?? ''

  const filters = useMemo<CatalogFilters>(
    () => ({
      minPrice: params.get('minPrice') ?? '',
      maxPrice: params.get('maxPrice') ?? '',
      inStock: params.get('inStock') === '1',
      colorIds: ids(params.get('colors')),
      sizeIds: ids(params.get('sizes')),
      angleIds: ids(params.get('angles')),
    }),
    [params],
  )

  function nextParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => {
      if (v === null || v === '') next.delete(k)
      else next.set(k, v)
    })
    if (!('page' in patch)) next.set('page', '1')
    return next
  }

  function updateParams(patch: Record<string, string | null>) {
    setParams(nextParams(patch))
  }

  /** Link target for a category tab, keeping the other filters. */
  function categoryHref(slug: string | null) {
    return `/articles?${nextParams({ category: slug })}`
  }

  function applyFilters(f: CatalogFilters) {
    updateParams({
      minPrice: f.minPrice || null,
      maxPrice: f.maxPrice || null,
      inStock: f.inStock ? '1' : null,
      colors: f.colorIds.length ? f.colorIds.join(',') : null,
      sizes: f.sizeIds.length ? f.sizeIds.join(',') : null,
      angles: f.angleIds.length ? f.angleIds.join(',') : null,
    })
  }

  function clearFilters() {
    updateParams({
      minPrice: null,
      maxPrice: null,
      inStock: null,
      colors: null,
      sizes: null,
      angles: null,
      category: null,
      search: null,
    })
  }

  return { page, sort, category, search, filters, updateParams, categoryHref, applyFilters, clearFilters }
}
