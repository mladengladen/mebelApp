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
      <legend className="flex flex-wrap items-baseline gap-2">
        <span className="eyebrow">{t('filterByColor')}</span>
        {chosen ? (
          <span className="rounded-[var(--radius-sm)] bg-[var(--color-text)] px-2 py-0.5 text-sm font-medium text-[var(--color-bg)]">
            {chosen.name}
          </span>
        ) : (
          <span className="text-sm text-[var(--color-text-muted)]">{t('selectColor')}</span>
        )}
      </legend>
      <div className="flex flex-wrap gap-2.5">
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
                // One ring only: faint when not chosen, full ink when chosen (the name beside the label says which).
                'relative inline-flex size-12 items-center justify-center rounded-full border-2 transition-[border-color] duration-[var(--duration-normal)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-text)]',
                selected
                  ? 'border-[var(--color-text)]'
                  : 'border-[color-mix(in_srgb,var(--color-text)_22%,transparent)] hover:border-[color-mix(in_srgb,var(--color-text)_55%,transparent)]',
              )}
            >
              <span
                aria-hidden="true"
                className="size-9 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-text)_10%,transparent)]"
                style={{ backgroundColor: o.hexCode ?? 'var(--color-surface)' }}
              />
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
