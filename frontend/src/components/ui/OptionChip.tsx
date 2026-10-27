import { clsx } from 'clsx'
import type { ButtonHTMLAttributes } from 'react'

type OptionChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected: boolean
  /** Swatch color for color options; the name is always shown too (never color alone). */
  hexCode?: string | null
}

/** Toggle chip for filter values and variant options (size, color, angle). */
export function OptionChip({ selected, hexCode, className, children, ...props }: OptionChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={clsx(
        'relative inline-flex min-h-11 items-center gap-2.5 overflow-hidden rounded-[var(--radius-md)] border bg-transparent px-4 text-sm transition-[border-color,box-shadow,color] duration-[var(--duration-normal)]',
        // Unavailable: faded and struck through with a diagonal hairline, so it never reads as just "not chosen".
        'disabled:cursor-not-allowed disabled:text-[var(--color-text-muted)] disabled:opacity-40 disabled:shadow-none',
        'disabled:before:pointer-events-none disabled:before:absolute disabled:before:inset-0 disabled:before:content-[""]',
        'disabled:before:bg-[linear-gradient(to_top_right,transparent_calc(50%-0.5px),var(--color-text-muted)_calc(50%-0.5px),var(--color-text-muted)_calc(50%+0.5px),transparent_calc(50%+0.5px))]',
        // Selected is a stroke, not a fill: a doubled ink hairline. Unselected stays at full strength.
        selected
          ? 'border-[var(--color-text)] text-[var(--color-text)] shadow-[inset_0_0_0_1px_var(--color-text)]'
          : 'border-[var(--color-border)] text-[var(--color-text-soft)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)] disabled:hover:border-[var(--color-border)]',
        className,
      )}
      {...props}
    >
      {hexCode ? (
        <span
          aria-hidden="true"
          className={clsx(
            'size-4 shrink-0 rounded-full border border-[var(--color-border-strong)]',
          )}
          style={{ background: hexCode }}
        />
      ) : null}
      {children}
    </button>
  )
}
