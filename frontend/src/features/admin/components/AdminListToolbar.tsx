import { useEffect, useState, type ReactNode } from 'react'
import { clsx } from 'clsx'
import { Input } from '../../../components/ui/Input'

export type AdminFilterChip = {
  id: string
  label: string
  count?: number
  active?: boolean
  onSelect: () => void
}

/**
 * Debounced search (~300ms) plus optional filter chips for admin list pages.
 */
export function AdminListToolbar({
  search,
  onSearchChange,
  placeholder,
  chips,
  trailing,
}: {
  search: string
  onSearchChange: (value: string) => void
  placeholder: string
  chips?: AdminFilterChip[]
  trailing?: ReactNode
}) {
  const [local, setLocal] = useState(search)

  useEffect(() => {
    setLocal(search)
  }, [search])

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (local !== search) onSearchChange(local)
    }, 300)
    return () => window.clearTimeout(id)
  }, [local, search, onSearchChange])

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          className="min-h-11 max-w-xl flex-1 rounded-[var(--radius-lg)] bg-[var(--color-bg-elevated)]"
          value={local}
          onChange={(e) => setLocal(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
        {trailing}
      </div>
      {chips && chips.length > 0 ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filters">
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={chip.onSelect}
              aria-pressed={chip.active === true}
              className={clsx(
                'inline-flex min-h-11 items-center rounded-[var(--radius-md)] px-4 text-sm font-medium transition-colors',
                chip.active
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                  : 'border border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-text)] hover:bg-[var(--color-surface)]',
              )}
            >
              {chip.label}
              {chip.count != null ? <span className="ml-1.5 opacity-80">· {chip.count}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
