import { useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Button } from './Button'
import { Icon } from './Icon'
import { matchesOption, optionLabel, type SearchableOption } from './searchableOptions'

/**
 * Multi-choice dropdown with a search box and Select all / Deselect all (applied to the
 * options the search currently shows). The list opens inline so it never covers the form.
 */
export function SearchableMultiSelect<V extends number | string = number>({
  label,
  options,
  value,
  onChange,
  placeholder,
  disabled,
  error,
  className,
}: {
  label: string
  options: SearchableOption<V>[]
  value: V[]
  onChange: (value: V[]) => void
  placeholder?: string
  disabled?: boolean
  error?: string | null
  className?: string
}) {
  const { t, i18n } = useTranslation('common')
  const id = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const selected = useMemo(() => new Set<V>(value), [value])
  const filtered = useMemo(() => options.filter((o) => matchesOption(o, query)), [options, query])
  const chosen = options.filter((o) => selected.has(o.value))

  function toggle(v: V) {
    onChange(selected.has(v) ? value.filter((x) => x !== v) : [...value, v])
  }

  function selectAll() {
    const next = new Set(value)
    filtered.forEach((o) => next.add(o.value))
    onChange(options.map((o) => o.value).filter((v) => next.has(v)))
  }

  function deselectAll() {
    const drop = new Set(filtered.map((o) => o.value))
    onChange(value.filter((v) => !drop.has(v)))
  }

  function close() {
    setOpen(false)
    setQuery('')
  }

  return (
    <div
      ref={rootRef}
      className={className}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation()
          close()
          triggerRef.current?.focus()
        }
      }}
    >
      <span id={`${id}-label`} className="mb-2 block text-xs font-medium tracking-wide text-[var(--color-text-soft)]">
        {label}
      </span>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        aria-labelledby={`${id}-label ${id}-summary`}
        aria-invalid={error ? true : undefined}
        onClick={() => (open ? close() : setOpen(true))}
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-4 py-2 text-left text-base text-[var(--color-text)] transition-colors hover:border-[var(--color-text-soft)] aria-[invalid=true]:border-[var(--color-danger)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span id={`${id}-summary`} className={clsx('min-w-0 truncate', chosen.length === 0 && 'text-[var(--color-text-muted)]')}>
          {chosen.length === 0 ? placeholder ?? t('select') : t('selectedCount', { count: chosen.length })}
        </span>
        <Icon name="chevronDown" size={16} className={clsx('text-[var(--color-text-muted)] transition-transform', open && 'rotate-180')} />
      </button>

      {chosen.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={label}>
          {chosen.map((o) => (
            <li key={String(o.value)}>
              <button
                type="button"
                disabled={disabled}
                aria-label={t('removeItem', { label: optionLabel(o, i18n.language) })}
                onClick={() => toggle(o.value)}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-[var(--radius-full)] border border-[var(--color-border)] px-3 text-xs hover:border-[var(--color-border-strong)]"
              >
                {o.hexCode ? (
                  <span aria-hidden="true" className="size-3 rounded-full border border-[var(--color-border-strong)]" style={{ background: o.hexCode }} />
                ) : null}
                {optionLabel(o, i18n.language)}
                <Icon name="close" size={12} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {open ? (
        <div id={`${id}-panel`} className="mt-2 space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3">
          <input
            type="search"
            // The panel opens on an explicit click, so moving focus into its search box is expected.
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t('search')}
            placeholder={t('search')}
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-base focus:border-[var(--color-text)]"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={selectAll} disabled={filtered.length === 0}>
              {t('selectAll')}
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={deselectAll} disabled={filtered.every((o) => !selected.has(o.value))}>
              {t('deselectAll')}
            </Button>
          </div>
          <ul className="max-h-60 divide-y divide-[var(--color-border)] overflow-auto" aria-labelledby={`${id}-label`}>
            {filtered.length === 0 ? (
              <li className="px-1 py-3 text-sm text-[var(--color-text-muted)]">{t('noMatches')}</li>
            ) : (
              filtered.map((o) => (
                <li key={String(o.value)}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 px-1 py-2 text-sm">
                    <input type="checkbox" className="size-4 shrink-0" checked={selected.has(o.value)} onChange={() => toggle(o.value)} />
                    {o.hexCode ? (
                      <span aria-hidden="true" className="size-4 shrink-0 rounded-full border border-[var(--color-border-strong)]" style={{ background: o.hexCode }} />
                    ) : null}
                    <span className="min-w-0 flex-1 truncate">{optionLabel(o, i18n.language)}</span>
                    {o.hint ? <span className="shrink-0 text-xs text-[var(--color-text-muted)]">{o.hint}</span> : null}
                  </label>
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}

      {error ? <p className="mt-2 text-xs text-[var(--color-danger)]">{error}</p> : null}
    </div>
  )
}
