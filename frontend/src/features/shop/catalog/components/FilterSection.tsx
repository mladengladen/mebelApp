import { useId, useState, type ReactNode } from 'react'
import { clsx } from 'clsx'
import { Icon } from '../../../../components/ui/Icon'

/**
 * One collapsible filter group. Opens and closes with a soft height animation (grid rows 0fr → 1fr);
 * a closed group is inert, so Tab skips its fields. `count` shows how many values are chosen.
 */
export function FilterSection({
  title,
  count = 0,
  defaultOpen = false,
  children,
}: {
  title: string
  count?: number
  defaultOpen?: boolean
  children: ReactNode
}) {
  const id = useId()
  const [open, setOpen] = useState(defaultOpen)

  return (
    <section>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className="group flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text)]">
            {title}
            {count > 0 ? (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-primary)] px-1.5 text-[length:var(--text-2xs)] font-semibold tabular-nums text-[var(--color-primary-contrast)]">
                {count}
              </span>
            ) : null}
          </span>
          <span className="inline-flex size-8 items-center justify-center rounded-[var(--radius-full)] text-[var(--color-text-muted)] transition-colors duration-[var(--duration-fast)] group-hover:bg-[var(--color-surface)] group-hover:text-[var(--color-text)]">
            <Icon
              name="chevronDown"
              size={16}
              className={clsx('transition-transform duration-[var(--duration-normal)] ease-[var(--ease-out)]', open && 'rotate-180')}
            />
          </span>
        </button>
      </h3>
      <div
        id={id}
        inert={!open}
        className={clsx(
          'grid transition-[grid-template-rows,opacity] duration-[var(--duration-normal)] ease-[var(--ease-out)]',
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        {/* The side padding keeps focus rings of the fields inside from being clipped. */}
        <div className="-mx-1 min-h-0 overflow-hidden px-1">
          <div className="pb-5 pt-1">{children}</div>
        </div>
      </div>
    </section>
  )
}
