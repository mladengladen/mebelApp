import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Icon } from '../../../../components/ui/Icon'

const DEBOUNCE_MS = 400

/**
 * Catalog search box: filters the product grid as you type (after a short pause), or at once on
 * Enter. The URL `search` param is the source of truth, so chips, "Clear all" and Back stay in sync.
 */
export function CatalogSearch({
  value,
  onSearch,
  className,
}: {
  /** Current `search` from the URL. */
  value: string
  /** Called with the trimmed query; `replace` is true while refining a search, so history keeps one entry. */
  onSearch: (query: string, replace: boolean) => void
  className?: string
}) {
  const { t } = useTranslation('catalog')
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState(value)
  const [synced, setSynced] = useState(value)

  // The URL changed from outside (chip removed, Clear all, Back): show that value.
  if (value !== synced) {
    setSynced(value)
    setDraft(value)
  }

  // Keep the latest callback without restarting the debounce timer.
  const onSearchRef = useRef(onSearch)
  useEffect(() => {
    onSearchRef.current = onSearch
  }, [onSearch])

  useEffect(() => {
    const q = draft.trim()
    if (q === value) return
    // Starting a search adds one history entry (Back returns to the unfiltered list);
    // refining an existing search replaces it, so Back never steps through keystrokes.
    const timer = window.setTimeout(() => onSearchRef.current(q, value !== ''), DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [draft, value])

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const q = draft.trim()
    if (q !== value) onSearch(q, false)
  }

  return (
    <form role="search" onSubmit={onSubmit} className={clsx('space-y-3', className)}>
      <label htmlFor={`${id}-q`} className="eyebrow block text-[var(--color-text)]">
        {t('search')}
      </label>
      <div className="flex h-12 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] pl-3 text-[var(--color-text)] transition-colors duration-[var(--duration-fast)] focus-within:border-[var(--color-text)] focus-within:ring-1 focus-within:ring-[var(--color-text)]">
        <Icon name="search" size={18} className="shrink-0 text-[var(--color-text-muted)]" />
        <input
          ref={inputRef}
          id={`${id}-q`}
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          value={draft}
          placeholder={t('searchPlaceholder')}
          onChange={(e) => setDraft(e.target.value)}
          // The box border + ring is this field's focus indicator, so the global *:focus-visible
          // outline (unlayered, so it beats utilities) is overridden with !.
          className="h-full w-full min-w-0 bg-transparent text-base text-[var(--color-text)] outline-none! placeholder:text-[var(--color-text-muted)] [&::-webkit-search-cancel-button]:appearance-none"
        />
        {draft ? (
          <button
            type="button"
            aria-label={t('clearSearch')}
            onClick={() => {
              setDraft('')
              if (value) onSearch('', false)
              inputRef.current?.focus()
            }}
            className="inline-flex size-11 shrink-0 items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
          >
            <Icon name="close" size={16} />
          </button>
        ) : (
          <span className="w-2 shrink-0" aria-hidden="true" />
        )}
      </div>
    </form>
  )
}
