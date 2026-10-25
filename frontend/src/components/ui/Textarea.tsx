import { clsx } from 'clsx'
import type { TextareaHTMLAttributes } from 'react'

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={clsx(
        'min-h-32 w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-4 py-3 text-base leading-relaxed text-[var(--color-text)] transition-colors duration-[var(--duration-normal)] placeholder:text-[var(--color-text-muted)] hover:border-[var(--color-text-soft)] focus:border-[var(--color-text)] aria-[invalid=true]:border-[var(--color-danger)]',
        className,
      )}
      {...props}
    />
  )
}
