import { clsx } from 'clsx'
import type { InputHTMLAttributes, ReactNode } from 'react'

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: ReactNode }

/** Labelled checkbox with a 44px tap row and a square ink box; long labels wrap beside the box. */
export function Checkbox({ label, className, ...props }: CheckboxProps) {
  return (
    <label className={clsx('flex cursor-pointer items-start gap-3 py-3 text-sm leading-5 text-[var(--color-text)]', className)}>
      <span className="relative mt-px inline-flex size-[1.125rem] shrink-0">
        <input
          type="checkbox"
          className="peer size-full cursor-pointer appearance-none rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] transition-colors checked:border-[var(--color-primary)] checked:bg-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-50"
          {...props}
        />
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full text-[var(--color-primary-contrast)] opacity-0 peer-checked:opacity-100"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      </span>
      <span>{label}</span>
    </label>
  )
}
