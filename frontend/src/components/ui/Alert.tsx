import { clsx } from 'clsx'
import type { ReactNode } from 'react'

const tones = {
  danger: 'border-[var(--color-danger)] text-[var(--color-danger)]',
  success: 'border-[var(--color-success)] text-[var(--color-success)]',
  info: 'border-[var(--color-border-strong)] text-[var(--color-text-soft)]',
} as const

/** Inline message with a left rule. Errors are announced immediately, others politely. */
export function Alert({ tone = 'info', children, className }: { tone?: keyof typeof tones; children: ReactNode; className?: string }) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={clsx('border-l-2 bg-[var(--color-bg-elevated)] px-4 py-3 text-sm leading-relaxed', tones[tone], className)}
    >
      {children}
    </div>
  )
}
