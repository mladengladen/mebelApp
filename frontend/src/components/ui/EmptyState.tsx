import type { ReactNode } from 'react'

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-16 text-center">
      <span aria-hidden="true" className="block h-px w-12 bg-[var(--color-border-strong)]" />
      <h2 className="text-[1.75rem] leading-tight text-[var(--color-text)]">{title}</h2>
      {description ? <p className="max-w-sm text-[var(--color-text-muted)]">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}
