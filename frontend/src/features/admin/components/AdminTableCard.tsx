import type { ReactNode } from 'react'
import { clsx } from 'clsx'

/** Rounded white card that wraps admin data tables / lists. */
export function AdminTableCard({
  children,
  className,
  scroll = true,
}: {
  children: ReactNode
  className?: string
  /** Horizontal scroll on small screens (default true). */
  scroll?: boolean
}) {
  return (
    <div
      className={clsx(
        'rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-sm)]',
        scroll && 'overflow-x-auto',
        className,
      )}
    >
      {children}
    </div>
  )
}
