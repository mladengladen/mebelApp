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
                'relative inline-flex size-12 items-center justify-center rounded-full transition-[border-color,box-shadow,transform] duration-[var(--duration-normal)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-text)]',
                selected
                  ? 'scale-105 border-[3px] border-[var(--color-text)] shadow-[0_0_0_3px_var(--color-bg),0_0_0_5px_var(--color-text)]'
                  : 'border-2 border-[var(--color-border-strong)] hover:border-[var(--color-text)]',
              )}
            >
              <span
                aria-hidden="true"
                className="size-8 rounded-full border border-[var(--color-border)]"
                style={{ backgroundColor: o.hexCode ?? 'var(--color-surface)' }}
              />
              {selected ? (
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-[var(--color-text)] text-[0.5625rem] font-bold leading-none text-[var(--color-bg)]"
                >
                  ✓
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
