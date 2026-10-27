import { useTranslation } from 'react-i18next'
import { Icon } from '../../../../components/ui/Icon'
import { Select } from '../../../../components/ui/Select'

const SORTS = [
  { value: 'newest', key: 'sortNewest' },
  { value: 'price_asc', key: 'sortPriceAsc' },
  { value: 'price_desc', key: 'sortPriceDesc' },
  { value: 'name', key: 'sortName' },
] as const

/** Result count, the Filters button (below desktop), and sorting. */
export function CatalogToolbar({
  totalCount,
  loading,
  sort,
  activeFilterCount,
  onSortChange,
  onOpenFilters,
}: {
  totalCount: number
  loading: boolean
  sort: string
  activeFilterCount: number
  onSortChange: (sort: string) => void
  onOpenFilters: () => void
}) {
  const { t } = useTranslation('catalog')

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <p className="order-last w-full text-sm text-[var(--color-text-muted)] sm:order-none sm:w-auto" aria-live="polite">
        {loading ? '\u00a0' : t('resultCount', { count: totalCount })}
      </p>
      <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center sm:gap-4">
        <button
          type="button"
          onClick={onOpenFilters}
          aria-haspopup="dialog"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] px-4 text-sm transition-colors hover:border-[var(--color-text)] lg:hidden"
        >
          <Icon name="filters" size={18} />
          {activeFilterCount > 0 ? t('filtersWithCount', { count: activeFilterCount }) : t('filters')}
        </button>
        <label className="flex items-center gap-3">
          <span className="eyebrow hidden text-[var(--color-text-muted)] sm:inline">{t('sort')}</span>
          <span className="sr-only sm:hidden">{t('sort')}</span>
          <Select className="w-full sm:w-auto" value={sort} onChange={(e) => onSortChange(e.target.value)}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {t(s.key)}
              </option>
            ))}
          </Select>
        </label>
      </div>
    </div>
  )
}
