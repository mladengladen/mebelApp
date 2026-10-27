import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Icon } from './Icon'
import { matchesOption, optionLabel, type SearchableOption } from './searchableOptions'

/**
 * Single-choice dropdown with a search box (combobox + listbox). Search matches the Macedonian
 * and English labels; option labels follow the UI language.
 */
export function SearchableSelect<V extends number | string = number>({
  label,
  options,
  value,
  onChange,
  placeholder,
  required,
  clearable = false,
  disabled,
  error,
  className,
}: {
  label: string
  options: SearchableOption<V>[]
  value: V | null
  onChange: (value: V | null) => void
  placeholder?: string
  required?: boolean
  /** Shows a clear button once something is chosen. */
  clearable?: boolean
  disabled?: boolean
  error?: string | null
  className?: string
}) {
  const { t, i18n } = useTranslation('common')
  const id = useId()
  const listId = `${id}-list`
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const selected = options.find((o) => o.value === value) ?? null
  const filtered = useMemo(() => options.filter((o) => matchesOption(o, query)), [options, query])
  const activeIndex = Math.min(active, Math.max(filtered.length - 1, 0))

  function openList() {
    if (disabled) return
    setOpen(true)
    const at = filtered.findIndex((o) => o.value === value)
    setActive(at >= 0 ? at : 0)
  }

  function close() {
    setOpen(false)
    setQuery('')
  }

  function choose(option: SearchableOption<V> | undefined) {
    if (!option) return
    onChange(option.value)
    close()
    inputRef.current?.focus()
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) openList()
      else setActive((i) => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) openList()
      else setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && open) {
      e.preventDefault()
      choose(filtered[activeIndex])
    } else if (e.key === 'Escape' && open) {
      e.stopPropagation()
      close()
    }
  }

  return (
    <div
      ref={rootRef}
      className={clsx('relative', className)}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) close()
      }}
    >
      <label htmlFor={`${id}-input`} className="mb-2 block text-xs font-medium tracking-wide text-[var(--color-text-soft)]">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-[var(--color-accent)]">
            *
          </span>
        ) : null}
      </label>
      <div className="relative">
        <input
          ref={inputRef}
          id={`${id}-input`}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-invalid={error ? true : undefined}
          aria-required={required}
          aria-activedescendant={open && filtered.length ? `${id}-opt-${activeIndex}` : undefined}
          autoComplete="off"
          disabled={disabled}
          value={open ? query : selected ? optionLabel(selected, i18n.language) : ''}
          placeholder={selected && open ? optionLabel(selected, i18n.language) : placeholder ?? t('select')}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
            setActive(0)
          }}
          onFocus={openList}
          onClick={openList}
          onKeyDown={onKeyDown}
          className="min-h-12 w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] py-2 pl-4 pr-20 text-base text-[var(--color-text)] transition-colors placeholder:text-[var(--color-text-muted)] hover:border-[var(--color-text-soft)] focus:border-[var(--color-text)] aria-[invalid=true]:border-[var(--color-danger)] disabled:cursor-not-allowed disabled:opacity-60"
        />
        <div className="absolute inset-y-0 right-1 flex items-center">
          {clearable && selected && !disabled ? (
            <button
              type="button"
              aria-label={t('clear')}
              className="inline-flex size-11 items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
              onClick={() => {
                onChange(null)
                close()
              }}
            >
              <Icon name="close" size={16} />
            </button>
          ) : null}
          <button
            type="button"
            tabIndex={-1}
            aria-label={label}
            disabled={disabled}
            className="inline-flex size-11 items-center justify-center text-[var(--color-text-muted)]"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (open) {
                close()
              } else {
                inputRef.current?.focus()
                openList()
              }
            }}
          >
            <Icon name="chevronDown" size={16} />
          </button>
        </div>
      </div>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] py-1 shadow-[var(--shadow-md)]"
        >
          {filtered.length === 0 ? (
            <li role="presentation" className="px-4 py-3 text-sm text-[var(--color-text-muted)]">
              {t('noMatches')}
            </li>
          ) : (
            filtered.map((o, i) => (
              <li
                key={String(o.value)}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={o.value === value}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(o)}
                onMouseEnter={() => setActive(i)}
                className={clsx(
                  'flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 text-sm',
                  i === activeIndex ? 'bg-[var(--color-surface)]' : null,
                  o.value === value ? 'font-semibold' : null,
                )}
              >
                {o.hexCode ? (
                  <span aria-hidden="true" className="size-4 shrink-0 rounded-full border border-[var(--color-border-strong)]" style={{ background: o.hexCode }} />
                ) : null}
                <span className="min-w-0 flex-1 truncate">{optionLabel(o, i18n.language)}</span>
                {o.hint ? <span className="shrink-0 text-xs text-[var(--color-text-muted)]">{o.hint}</span> : null}
                {o.value === value ? <Icon name="check" size={16} /> : null}
              </li>
            ))
          )}
        </ul>
      ) : null}

      {error ? <p className="mt-2 text-xs text-[var(--color-danger)]">{error}</p> : null}
    </div>
  )
}
