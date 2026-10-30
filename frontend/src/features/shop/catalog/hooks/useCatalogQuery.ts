import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

export const DIMENSIONS = ['width', 'height', 'depth'] as const
export type Dimension = (typeof DIMENSIONS)[number]

/** `minWidth` / `maxWidth` / `minHeight` ... (strings so a half-typed number survives the form). */
export type DimensionRangeKey = `min${Capitalize<Dimension>}` | `max${Capitalize<Dimension>}`

export type CatalogFilters = {
  minPrice: string
  maxPrice: string
  inStock: boolean
  colorIds: number[]
} & Record<DimensionRangeKey, string>

export const DIMENSION_RANGE_KEYS: DimensionRangeKey[] = [
  'minWidth',
  'maxWidth',
  'minHeight',
  'maxHeight',
  'minDepth',
  'maxDepth',
]

export const EMPTY_FILTERS: CatalogFilters = {
  minPrice: '',
  maxPrice: '',
  inStock: false,
  colorIds: [],
  minWidth: '',
  maxWidth: '',
  minHeight: '',
  maxHeight: '',
  minDepth: '',
  maxDepth: '',
}

const ids = (value: string | null) => (value ?? '').split(',').filter(Boolean).map(Number).filter((n) => Number.isFinite(n) && n > 0)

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
      minWidth: params.get('minWidth') ?? '',
      maxWidth: params.get('maxWidth') ?? '',
      minHeight: params.get('minHeight') ?? '',
      maxHeight: params.get('maxHeight') ?? '',
      minDepth: params.get('minDepth') ?? '',
      maxDepth: params.get('maxDepth') ?? '',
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

  /** `replace` swaps the history entry (used while typing in search, so Back skips each keystroke). */
  function updateParams(patch: Record<string, string | null>, options?: { replace?: boolean }) {
    setParams(nextParams(patch), { replace: options?.replace })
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
      ...Object.fromEntries(DIMENSION_RANGE_KEYS.map((k) => [k, f[k] || null])),
    })
  }

  function clearFilters() {
    updateParams({
      minPrice: null,
      maxPrice: null,
      inStock: null,
      colors: null,
      ...Object.fromEntries(DIMENSION_RANGE_KEYS.map((k) => [k, null])),
      category: null,
      search: null,
    })
  }

  return { page, sort, category, search, filters, updateParams, categoryHref, applyFilters, clearFilters }
}
