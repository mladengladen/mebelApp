import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'

export type Crumb = { label: string; to?: string }

/** Trail for category and article pages. The last crumb is the current page. */
export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  const { t } = useTranslation('common')

  return (
    <nav aria-label={t('breadcrumb')} className={clsx('min-w-0', className)}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--color-text-muted)]">
        {items.map((item, i) => {
          const last = i === items.length - 1
          return (
            <Fragment key={`${item.label}-${i}`}>
              <li className={clsx('min-w-0', last && 'truncate text-[var(--color-text)]')} aria-current={last ? 'page' : undefined}>
                {item.to && !last ? (
                  <Link to={item.to} className="inline-flex min-h-6 items-center hover:text-[var(--color-text)]">
                    {item.label}
                  </Link>
                ) : (
                  item.label
                )}
              </li>
              {!last ? (
                <li aria-hidden="true" className="text-[var(--color-border-strong)]">
                  /
                </li>
              ) : null}
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
