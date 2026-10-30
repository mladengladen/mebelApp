import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { clsx } from 'clsx'

type SwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: ReactNode
  description?: ReactNode
}

/** Accessible on/off switch with label (and optional description). */
export function Switch({ label, description, className, id, disabled, ...props }: SwitchProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const descId = description ? `${inputId}-desc` : undefined

  return (
    <label
      htmlFor={inputId}
      className={clsx(
        'flex cursor-pointer items-center justify-between gap-4 border-t border-[var(--color-border)] py-3.5 first:border-t-0 first:pt-0',
        disabled && 'cursor-not-allowed opacity-60',
        className,
      )}
    >
      <span className="min-w-0 space-y-0.5">
        <span className="block text-sm font-medium text-[var(--color-text)]">{label}</span>
        {description ? (
          <span id={descId} className="block text-xs text-[var(--color-text-muted)]">
            {description}
          </span>
        ) : null}
      </span>
      <span className="relative inline-flex h-6 w-10 shrink-0 items-center">
        <input
          id={inputId}
          type="checkbox"
          role="switch"
          disabled={disabled}
          aria-describedby={descId}
          className="peer sr-only"
          {...props}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[var(--color-border-strong)] transition-colors peer-checked:bg-[var(--color-text)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-text)]"
        />
        <span
          aria-hidden="true"
          className="absolute left-0.5 size-[1.125rem] rounded-full bg-[var(--color-bg-elevated)] shadow transition-transform peer-checked:translate-x-4"
        />
      </span>
    </label>
  )
}
