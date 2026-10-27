import { useId, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Icon } from '../ui/Icon'
import { useSearchSuggestions } from '../../hooks/useSearchSuggestions'

type Row = { key: string; label: string; hint?: string; image?: string | null; to: string }

/**
 * Search box with article and category suggestions (combobox + listbox).
 * Enter on a highlighted suggestion opens it; Enter otherwise searches the catalog.
 */
export function SiteSearch({
  onDone,
  autoFocus = false,
  className,
}: {
  /** Called after navigating (close the panel / menu). */
  onDone?: () => void
  autoFocus?: boolean
  className?: string
}) {
  const { t } = useTranslation(['catalog', 'common'])
  const navigate = useNavigate()
  const listId = useId()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const { suggestions, ready } = useSearchSuggestions(query)

  const rows = useMemo<Row[]>(
    () => [
      ...suggestions.categories.map((c) => ({
        key: `c-${c.id}`,
        label: c.name,
        hint: t('catalog:suggestCategory'),
        to: `/articles?category=${encodeURIComponent(c.slug)}`,
      })),
      ...suggestions.articles.map((a) => ({
        key: `a-${a.id}`,
        label: a.name,
        image: a.thumbnailUrl ?? null,
        to:
          a.preselectColorId != null
            ? `/articles/${a.slug}?color=${a.preselectColorId}`
            : `/articles/${a.slug}`,
      })),
    ],
    [suggestions, t],
  )

  const showList = open && query.trim().length >= 2 && ready
  const activeIndex = active >= 0 && active < rows.length ? active : -1

  function go(to: string) {
    setOpen(false)
    setQuery('')
    navigate(to)
    onDone?.()
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const row = rows[activeIndex]
    if (row) return go(row.to)
    const q = query.trim()
    if (q) go(`/articles?search=${encodeURIComponent(q)}`)
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' && rows.length) {
      e.preventDefault()
      setOpen(true)
      setActive((i) => (i + 1) % rows.length)
    } else if (e.key === 'ArrowUp' && rows.length) {
      e.preventDefault()
      setActive((i) => (i <= 0 ? rows.length - 1 : i - 1))
    } else if (e.key === 'Escape' && showList) {
      e.stopPropagation()
      setOpen(false)
    }
  }

  return (
    <form role="search" onSubmit={onSubmit} className={clsx('relative', className)} onKeyDown={onKeyDown}>
      <label className="sr-only" htmlFor={`${listId}-input`}>
        {t('catalog:search')}
      </label>
      <div className="flex items-center gap-3 border-b border-[var(--color-border-strong)] focus-within:border-[var(--color-text)]">
        <Icon name="search" size={20} className="text-[var(--color-text-muted)]" />
        <input
          id={`${listId}-input`}
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          autoFocus={autoFocus}
          autoComplete="off"
          value={query}
          placeholder={t('catalog:searchPlaceholder')}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
            setActive(-1)
          }}
          onFocus={() => setOpen(true)}
          className="min-h-12 w-full bg-transparent text-base text-[var(--color-text)] outline-none placeholder:text-[var(--color-text-muted)]"
        />
      </div>

      {showList ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={t('catalog:suggestions')}
          className="absolute inset-x-0 top-full z-[var(--z-drawer)] mt-1 max-h-[70vh] overflow-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] py-1 shadow-[var(--shadow-md)]"
        >
          {rows.length === 0 ? (
            <li role="presentation" className="px-4 py-3 text-sm text-[var(--color-text-muted)]">
              {t('catalog:noSuggestions')}
            </li>
          ) : (
            rows.map((r, i) => (
              <li
                key={r.key}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === activeIndex}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(r.to)}
                onMouseEnter={() => setActive(i)}
                className={clsx(
                  'flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 text-sm',
                  i === activeIndex ? 'bg-[var(--color-surface)]' : null,
                )}
              >
                {r.image !== undefined ? (
                  <span className="aspect-[3/2] w-12 shrink-0 overflow-hidden rounded-[var(--radius-sm)] bg-[var(--color-surface)]">
                    {r.image ? <img src={r.image} alt="" width={48} height={32} className="h-full w-full object-cover" /> : null}
                  </span>
                ) : null}
                <span className="min-w-0 flex-1 truncate">{r.label}</span>
                {r.hint ? <span className="eyebrow shrink-0 text-[var(--color-text-muted)]">{r.hint}</span> : null}
              </li>
            ))
          )}
        </ul>
      ) : null}
    </form>
  )
}
