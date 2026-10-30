import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../../../components/ui/Icon'
import { Select } from '../../../../components/ui/Select'

const SORTS = [
  { value: 'newest', key: 'sortNewest' },
  { value: 'price_asc', key: 'sortPriceAsc' },
  { value: 'price_desc', key: 'sortPriceDesc' },
  { value: 'name', key: 'sortName' },
] as const

/**
 * Subcategory links + result count, the Filters button (below desktop), and sorting.
 * The count row keeps one fixed height with or without subcategories, so the grid never jumps.
 */
export function CatalogToolbar({
  totalCount,
  loading,
  sort,
  activeFilterCount,
  subcategories,
  onSortChange,
  onOpenFilters,
}: {
  totalCount: number
  loading: boolean
  sort: string
  activeFilterCount: number
  /** The active category's subcategory links, if it has any. */
  subcategories?: ReactNode
  onSortChange: (sort: string) => void
  onOpenFilters: () => void
}) {
  const { t } = useTranslation('catalog')

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="order-last flex h-11 w-full min-w-0 items-center gap-4 sm:order-none sm:w-auto sm:flex-1">
        {subcategories}
        <p className="ml-auto shrink-0 text-sm text-[var(--color-text-muted)] first:ml-0" aria-live="polite">
          {loading ? '\u00a0' : t('resultCount', { count: totalCount })}
        </p>
      </div>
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
