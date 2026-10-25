import { useTranslation } from 'react-i18next'
import { formatMKD } from '../../../../lib/formatMKD'
import type { FilterOptionsDto } from '../../types/catalog'
import type { ActiveFilterChip } from '../components/ActiveFilters'
import type { CatalogFilters } from './useCatalogQuery'

/** One removable chip per filter currently in the URL. Removing a chip updates the URL directly. */
export function useActiveFilterChips(
  filters: CatalogFilters,
  search: string,
  options: FilterOptionsDto,
  updateParams: (patch: Record<string, string | null>) => void,
): ActiveFilterChip[] {
  const { t, i18n } = useTranslation('catalog')
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const chips: ActiveFilterChip[] = []
  const amount = (value: string) => (Number.isNaN(Number(value)) ? value : formatMKD(Number(value), locale))

  if (search) chips.push({ key: 'search', label: `“${search}”`, onRemove: () => updateParams({ search: null }) })
  if (filters.minPrice) {
    chips.push({ key: 'min', label: t('priceFrom', { amount: amount(filters.minPrice) }), onRemove: () => updateParams({ minPrice: null }) })
  }
  if (filters.maxPrice) {
    chips.push({ key: 'max', label: t('priceTo', { amount: amount(filters.maxPrice) }), onRemove: () => updateParams({ maxPrice: null }) })
  }
  if (filters.inStock) chips.push({ key: 'stock', label: t('inStockOnly'), onRemove: () => updateParams({ inStock: null }) })

  const groups = [
    { param: 'colors', ids: filters.colorIds, list: options.colors },
    { param: 'sizes', ids: filters.sizeIds, list: options.sizes },
    { param: 'angles', ids: filters.angleIds, list: options.angles },
  ] as const

  for (const g of groups) {
    for (const id of g.ids) {
      const name = g.list.find((o) => o.id === id)?.name
      if (!name) continue
      const rest = g.ids.filter((x) => x !== id)
      chips.push({ key: `${g.param}-${id}`, label: name, onRemove: () => updateParams({ [g.param]: rest.length ? rest.join(',') : null }) })
    }
  }

  return chips
}
