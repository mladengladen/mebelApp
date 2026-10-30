import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import type { CategoryDto } from '../../types/catalog'

const pill = 'inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-[var(--radius-md)] px-3 text-sm transition-colors'
const pillState = (current: boolean) =>
  current ? 'bg-[var(--color-surface)] text-[var(--color-text)]' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'

/**
 * The active parent category's subcategories as one scrollable line of links. Rendered inside the
 * toolbar row (which is always there), so choosing a category never pushes the results down.
 */
export function SubcategoryLinks({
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
  if (!parent || children.length === 0) return null

  return (
    <nav aria-label={t('subcategoriesOf', { category: parent.name })} className="min-w-0 flex-1 overflow-x-auto">
      <ul className="flex gap-1">
        <li>
          <Link to={hrefFor(parent.slug)} aria-current={parent.slug === active ? 'page' : undefined} className={clsx(pill, pillState(parent.slug === active))}>
            {t('allIn', { category: parent.name })}
          </Link>
        </li>
        {children.map((ch) => (
          <li key={ch.id}>
            <Link to={hrefFor(ch.slug)} aria-current={ch.slug === active ? 'page' : undefined} className={clsx(pill, pillState(ch.slug === active))}>
              {ch.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
