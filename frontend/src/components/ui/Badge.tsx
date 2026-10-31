import { cva, type VariantProps } from 'class-variance-authority'
import { clsx } from 'clsx'
import type { HTMLAttributes } from 'react'

const badgeVariants = cva(
  'inline-flex min-h-6 items-center rounded-[var(--radius-full)] px-2.5 text-[length:var(--text-2xs)] font-semibold uppercase leading-none tracking-[0.16em]',
  {
    variants: {
      tone: {
        neutral: 'bg-[var(--color-surface)] text-[var(--color-text)]',
        paper: 'bg-[var(--color-bg-elevated)] text-[var(--color-text)]',
        accent: 'bg-[var(--color-accent)] text-[var(--color-accent-contrast)]',
        ink: 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
)

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={clsx(badgeVariants({ tone }), className)} {...props} />
}
