import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import type { CategoryDto } from '../../types/catalog'

const tab =
  'inline-flex min-h-11 shrink-0 items-center border-b py-2 text-sm transition-colors duration-[var(--duration-normal)]'
const tabState = (active: boolean) =>
  active
    ? 'border-[var(--color-text)] text-[var(--color-text)]'
    : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'

/** Top-level categories as underlined tabs; the active parent's subcategories as a second row. */
export function CategoryTabs({
  categories,
  active,
  hrefFor,
}: {
  categories: CategoryDto[]
  active: string
  hrefFor: (slug: string | null) => string
}) {
  const { t } = useTranslation('catalog')
  const parent = categories.find((c) => c.slug === active || c.children?.some((ch) => ch.slug === active))
  const children = parent?.children ?? []

  return (
    <nav aria-label={t('categories')} className="space-y-3">
      <div className="-mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)]">
        <ul className="flex gap-8 border-b border-[var(--color-border)]">
          <li>
            <Link to={hrefFor(null)} className={clsx(tab, '-mb-px', tabState(!active))} aria-current={!active ? 'page' : undefined}>
              {t('allCategories')}
            </Link>
          </li>
          {categories.map((c) => {
            const isActive = parent?.id === c.id
            return (
              <li key={c.id}>
                <Link to={hrefFor(c.slug)} className={clsx(tab, '-mb-px', tabState(isActive))} aria-current={c.slug === active ? 'page' : undefined}>
                  {c.name}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>

      {parent && children.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          <li>
            <Link
              to={hrefFor(parent.slug)}
              className={clsx('inline-flex min-h-11 items-center rounded-[var(--radius-md)] px-3 text-sm', parent.slug === active ? 'bg-[var(--color-surface)]' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]')}
            >
              {t('allIn', { category: parent.name })}
            </Link>
          </li>
          {children.map((ch) => (
            <li key={ch.id}>
              <Link
                to={hrefFor(ch.slug)}
                aria-current={ch.slug === active ? 'page' : undefined}
                className={clsx('inline-flex min-h-11 items-center rounded-[var(--radius-md)] px-3 text-sm', ch.slug === active ? 'bg-[var(--color-surface)]' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]')}
              >
                {ch.name}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </nav>
  )
}
