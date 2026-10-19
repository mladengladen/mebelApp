import { clsx } from 'clsx'
import type { InputHTMLAttributes } from 'react'

export type InputProps = InputHTMLAttributes<HTMLInputElement>

export function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={clsx(
        'min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-muted)]',
        className,
      )}
      {...props}
    />
  )
}
