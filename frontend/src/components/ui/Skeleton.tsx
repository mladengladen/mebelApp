import { clsx } from 'clsx'

/** Placeholder block shaped like the content that is loading. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={clsx('block animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-surface)] motion-reduce:animate-none', className)}
    />
  )
}
