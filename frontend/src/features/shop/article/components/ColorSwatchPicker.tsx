import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import type { FilterOption } from '../../types/catalog'

/** Circular colour dots — pick a colour before fabrics are shown. */
export function ColorSwatchPicker({
  options,
  chosenId,
  onChoose,
}: {
  options: FilterOption[]
  chosenId: number | null
  onChoose: (id: number) => void
}) {
  const { t } = useTranslation('catalog')
  if (!options.length) return null
  const chosen = options.find((o) => o.id === chosenId)

  return (
    <fieldset className="space-y-3">
      <legend className="flex items-baseline gap-2">
        <span className="eyebrow">{t('filterByColor')}</span>
        {chosen ? <span className="text-sm text-[var(--color-text-muted)]">{chosen.name}</span> : null}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const selected = chosenId === o.id
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={selected}
              aria-label={o.name}
              title={o.name}
              onClick={() => onChoose(o.id)}
              className={clsx(
                'inline-flex size-11 items-center justify-center rounded-full border transition-[border-color,box-shadow] duration-[var(--duration-normal)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-text)]',
                selected
                  ? 'border-[var(--color-text)] shadow-[inset_0_0_0_2px_var(--color-bg),0_0_0_1px_var(--color-text)]'
                  : 'border-[var(--color-border-strong)] hover:border-[var(--color-text)]',
              )}
            >
              <span
                aria-hidden="true"
                className="size-8 rounded-full border border-[var(--color-border)]"
                style={{ backgroundColor: o.hexCode ?? 'var(--color-surface)' }}
              />
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
