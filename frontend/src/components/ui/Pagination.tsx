import { clsx } from 'clsx'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'

/** Page numbers to show: first, last, and the current page with one neighbour each side. */
function visiblePages(page: number, totalPages: number): (number | 'gap')[] {
  const pages = new Set([1, totalPages, page - 1, page, page + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b)
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? (['gap', p] as const) : [p]))
}

const cell =
  'inline-flex size-11 items-center justify-center rounded-[var(--radius-full)] text-sm tabular-nums transition-colors duration-[var(--duration-normal)]'

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number
  totalPages: number
  onChange: (page: number) => void
}) {
  const { t } = useTranslation('common')
  if (totalPages <= 1) return null

  return (
    <nav aria-label={t('pagination')} className="flex items-center justify-center gap-1">
      <button
        type="button"
        className={clsx(cell, 'hover:bg-[var(--color-surface)] disabled:opacity-35 disabled:hover:bg-transparent')}
        disabled={page <= 1}
        aria-label={t('previousPage')}
        onClick={() => onChange(page - 1)}
      >
        <Icon name="chevronLeft" size={18} />
      </button>
      {visiblePages(page, totalPages).map((p, i) =>
        p === 'gap' ? (
          <span key={`gap-${i}`} aria-hidden="true" className={clsx(cell, 'text-[var(--color-text-muted)]')}>
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            aria-current={p === page ? 'page' : undefined}
            aria-label={t('pageN', { n: p })}
            onClick={() => onChange(p)}
            className={clsx(
              cell,
              p === page
                ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                : 'text-[var(--color-text)] hover:bg-[var(--color-surface)]',
            )}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        className={clsx(cell, 'hover:bg-[var(--color-surface)] disabled:opacity-35 disabled:hover:bg-transparent')}
        disabled={page >= totalPages}
        aria-label={t('nextPage')}
        onClick={() => onChange(page + 1)}
      >
        <Icon name="chevronRight" size={18} />
      </button>
    </nav>
  )
}
