import { clsx } from 'clsx'
import type { ReactNode } from 'react'

const dots = {
  neutral: 'bg-[var(--color-text-muted)]',
  progress: 'bg-[var(--color-accent)]',
  success: 'bg-[var(--color-success)]',
  danger: 'bg-[var(--color-danger)]',
} as const

export type StatusTone = keyof typeof dots

/** Status label with a colored dot; the text always carries the meaning (never color alone). */
export function StatusPill({ tone = 'neutral', children, className }: { tone?: StatusTone; children: ReactNode; className?: string }) {
  return (
    <span
      className={clsx(
        'inline-flex min-h-7 items-center gap-2 rounded-[var(--radius-full)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 text-xs font-medium text-[var(--color-text)]',
        className,
      )}
    >
      <span aria-hidden="true" className={clsx('size-1.5 rounded-full', dots[tone])} />
      {children}
    </span>
  )
}
