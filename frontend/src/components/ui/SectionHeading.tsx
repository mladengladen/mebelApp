import { clsx } from 'clsx'
import type { ReactNode } from 'react'

/** Eyebrow label + serif heading, with an optional action (e.g. "View all") on the right. */
export function SectionHeading({
  eyebrow,
  title,
  action,
  id,
  className,
}: {
  eyebrow?: string
  title: string
  action?: ReactNode
  id?: string
  className?: string
}) {
  return (
    <div className={clsx('flex flex-wrap items-end justify-between gap-x-8 gap-y-4', className)}>
      <div className="max-w-2xl space-y-4">
        {eyebrow ? <p className="eyebrow text-[var(--color-text-muted)]">{eyebrow}</p> : null}
        <h2 id={id} className="display-heading text-[length:var(--text-4xl)]">
          {title}
        </h2>
      </div>
      {action}
    </div>
  )
}
