import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Icon } from '../../../../components/ui/Icon'
import type { CategoryDto } from '../../types/catalog'

const row = 'flex min-w-0 flex-1 items-center transition-[color,transform] duration-[var(--duration-normal)] ease-[var(--ease-out)]'
// Names are editorial serif (subcategories a size smaller); they ease right a touch on hover.
const parentRow = 'min-h-14 font-display text-[1.875rem] leading-none tracking-[var(--tracking-display)] [font-synthesis:none] hover:translate-x-1'
const childRow = 'min-h-11 font-display text-[1.375rem] leading-none tracking-[var(--tracking-display)] [font-synthesis:none] hover:translate-x-1'
const rowState = (current: boolean) =>
  current ? 'text-[var(--color-text)]' : 'text-[var(--color-text-soft)] hover:text-[var(--color-text)]'

/**
 * Categories as a vertical list for the categories menu. The name opens the category; the arrow
 * beside it turns down and slides its subcategories open. The current category's branch starts open.
 */
export function CategoryTree({
  categories,
  active,
  hrefFor,
  onNavigate,
}: {
  categories: CategoryDto[]
  /** The current category slug; '' = all categories; null = none (outside the catalog). */
  active: string | null
  hrefFor: (slug: string | null) => string
  /** Called after a link is followed, so the menu can close. */
  onNavigate?: () => void
}) {
  const { t } = useTranslation('catalog')
  const activeParent = categories.find((c) => c.slug === active || c.children?.some((ch) => ch.slug === active))
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(() => new Set(activeParent ? [activeParent.id] : []))
  // The tree can arrive after the first render: open the current branch once it does.
  const [syncedParent, setSyncedParent] = useState(activeParent?.id)
  if (activeParent?.id !== syncedParent) {
    setSyncedParent(activeParent?.id)
    if (activeParent && !expanded.has(activeParent.id)) setExpanded(new Set(expanded).add(activeParent.id))
  }

  function toggle(id: number) {
    const next = new Set(expanded)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setExpanded(next)
  }

  return (
    <ul className="space-y-1">
      <li>
        <Link to={hrefFor(null)} onClick={onNavigate} aria-current={active === '' ? 'page' : undefined} className={clsx(row, parentRow, rowState(active === ''))}>
          {t('allCategories')}
        </Link>
      </li>
      {categories.map((c) => {
        const children = c.children ?? []
        const open = expanded.has(c.id)
        const panelId = `category-${c.id}-children`
        return (
          <li key={c.id}>
            <div className="flex items-center gap-2">
              <Link
                to={hrefFor(c.slug)}
                onClick={onNavigate}
                aria-current={c.slug === active ? 'page' : undefined}
                className={clsx(row, parentRow, rowState(c.slug === active || activeParent?.id === c.id))}
              >
                {c.name}
              </Link>
              {children.length > 0 ? (
                <button
                  type="button"
                  onClick={() => toggle(c.id)}
                  aria-expanded={open}
                  aria-controls={panelId}
                  aria-label={t('showSubcategories', { category: c.name })}
                  className="-mr-3 inline-flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-full)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]"
                >
                  <Icon
                    name="chevronRight"
                    size={20}
                    className={clsx('transition-transform duration-[var(--duration-normal)] ease-[var(--ease-out)]', open && 'rotate-90')}
                  />
                </button>
              ) : null}
            </div>
            {children.length > 0 ? (
              // Height animates through the grid row (0fr → 1fr); closed branches are inert so Tab skips them.
              <div
                id={panelId}
                inert={!open}
                className={clsx(
                  'grid transition-[grid-template-rows,opacity] duration-[var(--duration-normal)] ease-[var(--ease-out)]',
                  open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                )}
              >
                <ul aria-label={t('subcategoriesOf', { category: c.name })} className="min-h-0 overflow-hidden pb-3 pl-4">
                  {children.map((ch) => (
                    <li key={ch.id}>
                      <Link
                        to={hrefFor(ch.slug)}
                        onClick={onNavigate}
                        aria-current={ch.slug === active ? 'page' : undefined}
                        className={clsx(row, childRow, rowState(ch.slug === active))}
                      >
                        {ch.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
