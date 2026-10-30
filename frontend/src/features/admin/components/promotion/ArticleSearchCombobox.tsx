import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Icon } from '../../../../components/ui/Icon'
import type { CatalogArticleOption } from './promotionPricing'

/** Searchable combobox that lists catalog articles with a + action. */
export function ArticleSearchCombobox({
  query,
  onQueryChange,
  options,
  onAdd,
  disabled,
}: {
  query: string
  onQueryChange: (q: string) => void
  options: CatalogArticleOption[]
  onAdd: (article: CatalogArticleOption) => void
  disabled?: boolean
}) {
  const { t } = useTranslation('admin')
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [menuBox, setMenuBox] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(
    null,
  )

  useEffect(() => {
    setActive(0)
  }, [options, query])

  useLayoutEffect(() => {
    if (!open || !inputRef.current) {
      setMenuBox(null)
      return
    }

    function place() {
      const input = inputRef.current
      if (!input) return
      const rect = input.getBoundingClientRect()
      const gap = 6
      const pad = 12
      const footerPad = 88
      const spaceBelow = window.innerHeight - rect.bottom - gap - footerPad
      const spaceAbove = rect.top - gap - pad
      const openUp = spaceBelow < 160 && spaceAbove > spaceBelow
      const maxHeight = Math.max(120, Math.min(260, openUp ? spaceAbove : spaceBelow))
      setMenuBox({
        top: openUp ? rect.top - gap - maxHeight : rect.bottom + gap,
        left: rect.left,
        width: rect.width,
        maxHeight,
      })
    }

    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, options.length, query])

  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      const target = e.target as Node
      if (rootRef.current?.contains(target) || listRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true)
      return
    }
    if (e.key === 'Escape') {
      setOpen(false)
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(options.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter' && options[active]) {
      e.preventDefault()
      onAdd(options[active])
      onQueryChange('')
      setOpen(false)
    }
  }

  const menu =
    open && menuBox && typeof document !== 'undefined'
      ? createPortal(
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            style={{
              top: menuBox.top,
              left: menuBox.left,
              width: menuBox.width,
              maxHeight: menuBox.maxHeight,
            }}
            className="fixed z-[var(--z-drawer)] overflow-auto rounded-[0.875rem] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-1.5 shadow-[0_18px_40px_color-mix(in_srgb,var(--color-text)_12%,transparent)]"
          >
            {options.map((a, i) => (
              <li key={a.id} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  disabled={disabled}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    onAdd(a)
                    onQueryChange('')
                    setOpen(false)
                  }}
                  className={clsx(
                    'flex w-full items-center justify-between gap-3 rounded-[0.5625rem] px-3 py-2.5 text-left text-sm',
                    i === active && 'bg-[var(--color-surface)]',
                  )}
                >
                  <span className="min-w-0 truncate">{a.name}</span>
                  <span className="flex shrink-0 items-center gap-3.5">
                    <span className="text-[0.8125rem] text-[var(--color-text-muted)]">{a.price.toFixed(2)}</span>
                    <span
                      aria-hidden="true"
                      className="inline-grid size-[26px] place-items-center rounded-[var(--radius-sm)] bg-[var(--color-text)] text-base leading-none text-[var(--color-primary-contrast)]"
                    >
                      +
                    </span>
                  </span>
                </button>
              </li>
            ))}
            {!options.length ? (
              <li className="px-3 py-2.5 text-sm text-[var(--color-text-muted)]">{t('noArticleSearchResults')}</li>
            ) : null}
          </ul>,
          document.body,
        )
      : null

  return (
    <div ref={rootRef} className="relative mb-1.5">
      <label className="block">
        <span className="sr-only">{t('searchArticles')}</span>
        <span className="pointer-events-none absolute left-3.5 top-3.5 z-[1] text-[var(--color-text-muted)]">
          <Icon name="search" size={18} />
        </span>
        <input
          ref={inputRef}
          type="search"
          value={query}
          disabled={disabled}
          placeholder={t('searchArticlesToAdd')}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onQueryChange(e.target.value)
            setOpen(true)
          }}
          onKeyDown={onKeyDown}
          className="h-[46px] w-full rounded-[var(--radius-md)] border border-transparent bg-[var(--color-surface)] py-0 pl-[42px] pr-3.5 text-sm outline-none transition-[background-color,border-color,box-shadow] focus:border-[var(--color-text)] focus:bg-[var(--color-bg-elevated)] focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-text)_6%,transparent)]"
        />
      </label>
      {menu}
    </div>
  )
}
