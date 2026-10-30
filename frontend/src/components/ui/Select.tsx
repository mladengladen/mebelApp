import { clsx } from 'clsx'
import type { SelectHTMLAttributes } from 'react'
import { Icon } from './Icon'

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>

/** Native select (keeps the phone's own picker) with the shop's border and a thin chevron. */
export function Select({ className, children, ...props }: SelectProps) {
  return (
    <span className={clsx('relative inline-flex', className)}>
      <select
        className="min-h-12 w-full appearance-none rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] py-2 pl-4 pr-10 text-base text-[var(--color-text)] transition-colors hover:border-[var(--color-text-soft)] focus:border-[var(--color-text)] sm:text-sm"
        {...props}
      >
        {children}
      </select>
      <Icon name="chevronDown" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
    </span>
  )
}
