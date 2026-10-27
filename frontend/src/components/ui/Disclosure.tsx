import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { Icon } from './Icon'

/** Collapsible section on native <details>, so it works with the keyboard and without JavaScript. */
export function Disclosure({
  title,
  children,
  defaultOpen = false,
  className,
}: {
  title: ReactNode
  children: ReactNode
  defaultOpen?: boolean
  className?: string
}) {
  return (
    <details open={defaultOpen} className={clsx('group border-b border-[var(--color-border)]', className)}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="eyebrow text-[var(--color-text)]">{title}</span>
        <Icon
          name="chevronDown"
          size={18}
          className="text-[var(--color-text-muted)] transition-transform duration-[var(--duration-normal)] group-open:rotate-180"
        />
      </summary>
      <div className="pb-6">{children}</div>
    </details>
  )
}
