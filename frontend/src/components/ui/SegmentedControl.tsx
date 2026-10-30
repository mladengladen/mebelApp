import { useId } from 'react'
import { clsx } from 'clsx'

export type SegmentOption<T extends string | number> = {
  value: T
  label: string
}

/** Compact segmented toggle matching the promotion form reference tabs. */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  label,
  disabled,
  className,
  stretch,
}: {
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  disabled?: boolean
  className?: string
  /** Fill available width (status field in the details grid). */
  stretch?: boolean
}) {
  const id = useId()

  return (
    <div
      role="group"
      aria-label={label}
      id={id}
      className={clsx(
        'inline-flex gap-0.5 rounded-[var(--radius-md)] bg-[var(--color-surface)] p-1',
        stretch && 'flex w-full min-h-11',
        disabled && 'opacity-60',
        className,
      )}
    >
      {options.map((opt) => {
        const pressed = opt.value === value
        return (
          <button
            key={String(opt.value)}
            type="button"
            disabled={disabled}
            aria-pressed={pressed}
            onClick={() => onChange(opt.value)}
            className={clsx(
              'min-h-9 rounded-[var(--radius-sm)] px-3 text-xs font-semibold tracking-wide transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-text)]',
              stretch && 'flex-1',
              pressed
                ? 'bg-[var(--color-bg-elevated)] text-[var(--color-text)] shadow-sm'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]',
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
