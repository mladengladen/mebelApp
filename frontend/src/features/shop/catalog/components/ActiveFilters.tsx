import { useTranslation } from 'react-i18next'
import { Icon } from '../../../../components/ui/Icon'

export type ActiveFilterChip = { key: string; label: string; onRemove: () => void }

/** Removable chips for every filter in the URL, plus "Clear all". */
export function ActiveFilters({ chips, onClearAll }: { chips: ActiveFilterChip[]; onClearAll: () => void }) {
  const { t } = useTranslation('catalog')
  if (chips.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('activeFilters')}>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          aria-label={t('removeFilter', { label: chip.label })}
          className="inline-flex min-h-9 items-center gap-2 rounded-[var(--radius-full)] bg-[var(--color-surface)] py-1 pl-4 pr-3 text-xs text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface-strong)]"
        >
          {chip.label}
          <Icon name="close" size={14} />
        </button>
      ))}
      <button type="button" onClick={onClearAll} className="eyebrow link-underline ml-2 min-h-9">
        {t('clearAll')}
      </button>
    </div>
  )
}
