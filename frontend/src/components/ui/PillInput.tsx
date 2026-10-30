import { clsx } from 'clsx'
import type { InputHTMLAttributes } from 'react'

type PillInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  suffix?: string
  invalid?: boolean
}

/** Compact rounded numeric input used for discount % pills. */
export function PillInput({ suffix = '%', invalid, className, ...props }: PillInputProps) {
  return (
    <span className={clsx('relative inline-block w-full max-w-[7.5rem]', className)}>
      <input
        type="number"
        inputMode="decimal"
        className={clsx(
          'h-10 w-full appearance-none rounded-full border bg-[var(--color-bg-elevated)] py-0 pl-4 pr-8 text-center text-sm font-semibold tabular-nums text-[var(--color-text)] outline-none focus-visible:border-[var(--color-text)] focus-visible:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-text)_8%,transparent)] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
          invalid ? 'border-[var(--color-danger)]' : 'border-[var(--color-border)]',
        )}
        aria-invalid={invalid || undefined}
        {...props}
      />
      {suffix ? (
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[var(--color-text-muted)]">
          {suffix}
        </span>
      ) : null}
    </span>
  )
}
