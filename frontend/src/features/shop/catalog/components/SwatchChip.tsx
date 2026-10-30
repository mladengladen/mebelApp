import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { Icon } from '../../../../components/ui/Icon'

/** A color filter value as a pill: swatch + name (never color alone). Chosen pills fill with ink. */
export function SwatchChip({
  selected,
  hexCode,
  onClick,
  children,
}: {
  selected: boolean
  hexCode?: string | null
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={clsx(
        'inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-full)] border py-1.5 pl-1.5 pr-4 text-sm transition-[background-color,border-color,color,box-shadow] duration-[var(--duration-normal)] ease-[var(--ease-out)]',
        selected
          ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-contrast)] shadow-[var(--shadow-lift)]'
          : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-soft)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)]',
      )}
    >
      <span
        aria-hidden="true"
        className={clsx(
          'inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-full)] border',
          selected ? 'border-[var(--color-primary-contrast)]' : 'border-[var(--color-border)]',
        )}
        style={hexCode ? { background: hexCode } : undefined}
      >
        {selected ? (
          <span className="inline-flex size-4 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-primary)] text-[var(--color-primary-contrast)]">
            <Icon name="check" size={10} />
          </span>
        ) : null}
      </span>
      {children}
    </button>
  )
}
