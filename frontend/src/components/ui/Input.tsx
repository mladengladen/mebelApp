import { clsx } from 'clsx'
import type { InputHTMLAttributes } from 'react'

export type InputProps = InputHTMLAttributes<HTMLInputElement>

export function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={clsx(
        'min-h-12 w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-4 text-base text-[var(--color-text)] transition-colors duration-[var(--duration-normal)] placeholder:text-[var(--color-text-muted)] hover:border-[var(--color-text-soft)] focus:border-[var(--color-text)] aria-[invalid=true]:border-[var(--color-danger)] disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
      {...props}
    />
  )
}
