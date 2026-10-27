import { useTranslation } from 'react-i18next'
import { formatMKD } from '../../../../lib/formatMKD'
import type { FilterOptionsDto } from '../../types/catalog'
import type { ActiveFilterChip } from '../components/ActiveFilters'
import { DIMENSIONS, type CatalogFilters } from './useCatalogQuery'

const cap = (d: (typeof DIMENSIONS)[number]) => (d.charAt(0).toUpperCase() + d.slice(1)) as Capitalize<typeof d>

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

  for (const d of DIMENSIONS) {
    const min = filters[`min${cap(d)}`]
    const max = filters[`max${cap(d)}`]
    if (!min && !max) continue
    const label = t(`dimensionRange.${d}`, {
      range: min && max ? `${min}–${max}` : min ? `≥ ${min}` : `≤ ${max}`,
    })
    chips.push({ key: `dim-${d}`, label, onRemove: () => updateParams({ [`min${cap(d)}`]: null, [`max${cap(d)}`]: null }) })
  }

  for (const id of filters.colorIds) {
    const name = options.colors.find((o) => o.id === id)?.name
    if (!name) continue
    const rest = filters.colorIds.filter((x) => x !== id)
    chips.push({ key: `colors-${id}`, label: name, onRemove: () => updateParams({ colors: rest.length ? rest.join(',') : null }) })
  }

  return chips
}
