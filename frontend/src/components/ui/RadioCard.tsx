import { clsx } from 'clsx'
import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

type RadioCardProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'title'> & {
  title: ReactNode
  description?: ReactNode
  icon?: IconName
}

/** A native radio presented as a selectable card (delivery method, payment method). */
export function RadioCard({ title, description, icon, checked, className, ...props }: RadioCardProps) {
  const id = useId()
  return (
    <label
      className={clsx(
        'flex min-h-16 cursor-pointer items-start gap-4 rounded-[var(--radius-md)] border p-4 transition-colors duration-[var(--duration-normal)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--color-focus)]',
        checked
          ? 'border-[var(--color-text)] bg-[var(--color-bg-elevated)]'
          : 'border-[var(--color-border-strong)] hover:border-[var(--color-text-soft)]',
        className,
      )}
    >
      <input
        type="radio"
        checked={checked}
        className="peer sr-only"
        aria-labelledby={`${id}-title`}
        aria-describedby={description ? `${id}-desc` : undefined}
        {...props}
      />
      <span
        aria-hidden="true"
        className={clsx(
          'mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border',
          checked ? 'border-[var(--color-text)]' : 'border-[var(--color-border-strong)]',
        )}
      >
        {checked ? <span className="size-2.5 rounded-full bg-[var(--color-text)]" /> : null}
      </span>
      <span className="min-w-0 flex-1">
        <span id={`${id}-title`} className="block text-sm font-semibold text-[var(--color-text)]">
          {title}
        </span>
        {description ? (
          <span id={`${id}-desc`} className="mt-1 block text-sm text-[var(--color-text-muted)]">
            {description}
          </span>
        ) : null}
      </span>
      {icon ? <Icon name={icon} size={22} className="text-[var(--color-text-soft)]" /> : null}
    </label>
  )
}
