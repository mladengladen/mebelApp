import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import type { CategoryDto } from '../../types/catalog'

const tab =
  'inline-flex min-h-11 shrink-0 items-center whitespace-nowrap border-b py-2 text-sm transition-colors duration-[var(--duration-normal)]'
const tabState = (current: boolean) =>
  current
    ? 'border-[var(--color-text)] text-[var(--color-text)]'
    : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'

/**
 * A category's subcategories as underlined tabs under the page title ("All {parent}" first).
 * The row sits on the header's bottom rule, so the active tab's underline replaces it.
 */
export function SubcategoryLinks({
  parent,
  active,
  hrefFor,
}: {
  parent: CategoryDto
  active: string
  hrefFor: (slug: string | null) => string
}) {
  const { t } = useTranslation('catalog')
  const children = parent.children ?? []

  return (
    <nav aria-label={t('subcategoriesOf', { category: parent.name })}>
      <div className="-mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)]">
        <ul className="flex gap-8 border-b border-[var(--color-border)]">
          <li>
            <Link
              to={hrefFor(parent.slug)}
              aria-current={parent.slug === active ? 'page' : undefined}
              className={clsx(tab, '-mb-px', tabState(parent.slug === active))}
            >
              {t('allIn', { category: parent.name })}
            </Link>
          </li>
          {children.map((ch) => (
            <li key={ch.id}>
              <Link
                to={hrefFor(ch.slug)}
                aria-current={ch.slug === active ? 'page' : undefined}
                className={clsx(tab, '-mb-px', tabState(ch.slug === active))}
              >
                {ch.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
