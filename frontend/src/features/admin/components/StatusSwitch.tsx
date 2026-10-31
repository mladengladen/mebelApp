import { clsx } from 'clsx'

/**
 * Compact active/inactive switch for list rows.
 * Callers should stop row navigation when interacting with this control.
 */
export function StatusSwitch({
  checked,
  disabled,
  ariaLabel,
  activeLabel,
  inactiveLabel,
  onChange,
}: {
  checked: boolean
  disabled?: boolean
  ariaLabel: string
  activeLabel: string
  inactiveLabel: string
  onChange: (next: boolean) => void
}) {
  return (
    <label
      className={clsx(
        'inline-flex min-h-11 cursor-pointer items-center gap-2',
        disabled && 'cursor-not-allowed opacity-60',
      )}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <span className="relative inline-flex h-6 w-10 shrink-0 items-center">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          aria-label={ariaLabel}
          className="peer sr-only"
          onChange={(e) => onChange(e.target.checked)}
        />
        <span
          aria-hidden="true"
          className={clsx(
            'absolute inset-0 rounded-full transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-accent)]',
            checked ? 'bg-[var(--admin-status-on,#2F5D3A)]' : 'bg-[var(--color-border-strong)]',
          )}
        />
        <span
          aria-hidden="true"
          className={clsx(
            'absolute left-0.5 size-[1.125rem] rounded-full bg-[var(--color-bg-elevated)] shadow transition-transform',
            checked && 'translate-x-4',
          )}
        />
      </span>
      <span
        className={clsx(
          'text-sm font-medium',
          checked ? 'text-[var(--admin-status-on,#2F5D3A)]' : 'text-[var(--color-text-muted)]',
        )}
      >
        {checked ? activeLabel : inactiveLabel}
      </span>
    </label>
  )
}
