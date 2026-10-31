import type { ReactNode } from 'react'
import { clsx } from 'clsx'
import './catalogFormShell.css'

/** Section card shared by category / promotion / article-aligned edit shells. */
export function CatalogFormCard({
  title,
  children,
  className,
}: {
  title?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={clsx('catalog-form-card', className)}>
      {title ? <h2 className="catalog-form-card__title">{title}</h2> : null}
      {children}
    </section>
  )
}
