import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../../../components/ui/Icon'

/**
 * Shared frame for every admin page: the header (optional back link, title, description, actions)
 * always sits in the same place, so switching pages never shifts the title.
 * `narrow` caps the body width for forms and detail views while keeping it left-aligned.
 */
export function AdminPage({
  title,
  description,
  back,
  actions,
  narrow = false,
  children,
}: {
  title: ReactNode
  description?: ReactNode
  back?: { to: string; label: string }
  actions?: ReactNode
  narrow?: boolean
  children: ReactNode
}) {
  return (
    <div className="animate-fade-up space-y-8">
      <header className="space-y-2 border-b border-[var(--color-border)] pb-6">
        {back ? (
          <Link
            to={back.to}
            className="-ml-1 inline-flex min-h-11 items-center gap-2 px-1 text-sm text-[var(--color-text-soft)] transition-colors hover:text-[var(--color-text)]"
          >
            <Icon name="arrowLeft" size={16} />
            {back.label}
          </Link>
        ) : null}
        <div className="flex flex-col gap-x-6 gap-y-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 max-w-2xl space-y-2">
            <h1 className="display-heading text-[length:var(--text-3xl)]">{title}</h1>
            {description ? (
              <div className="space-y-1 text-sm text-[var(--color-text-muted)]">
                {typeof description === 'string' ? <p>{description}</p> : description}
              </div>
            ) : null}
          </div>
          {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
        </div>
      </header>
      <div className={clsx('space-y-6', narrow && 'max-w-3xl')}>{children}</div>
    </div>
  )
}
