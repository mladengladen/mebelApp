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

/** Top-level categories as underlined tabs. Subcategories live in the toolbar row (SubcategoryLinks). */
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

  return (
    <nav aria-label={t('categories')}>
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
    </nav>
  )
}
