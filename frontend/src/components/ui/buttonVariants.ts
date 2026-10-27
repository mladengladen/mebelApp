import { cva, type VariantProps } from 'class-variance-authority'

// Each variant owns its case, tracking, height and padding so no two Tailwind classes fight.
const solid = 'min-h-11 min-w-11 rounded-[var(--radius-md)] uppercase tracking-[var(--tracking-button)]'
const solidVariants = ['primary', 'secondary', 'accent', 'inverse', 'danger'] as const

/** Shared by Button and ButtonLink so a link that looks like a button is styled the same way. */
export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-3 font-semibold transition-[background-color,color,border-color,opacity,background-size] duration-[var(--duration-normal)] ease-[var(--ease-luxe)] disabled:cursor-not-allowed disabled:opacity-45',
  {
    variants: {
      variant: {
        primary: `${solid} bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]`,
        secondary: `${solid} border border-[var(--color-text)] bg-transparent text-[var(--color-text)] hover:bg-[var(--color-text)] hover:text-[var(--color-primary-contrast)]`,
        accent: `${solid} bg-[var(--color-accent)] text-[var(--color-accent-contrast)] hover:bg-[var(--color-accent-hover)]`,
        inverse: `${solid} bg-[var(--color-inverse-text)] text-[var(--color-inverse-bg)] hover:bg-[var(--color-bg-elevated)]`,
        danger: `${solid} border border-[var(--color-danger)] bg-transparent text-[var(--color-danger)] hover:bg-[var(--color-danger)] hover:text-[var(--color-primary-contrast)]`,
        ghost:
          'min-h-11 min-w-11 rounded-[var(--radius-md)] px-3 text-sm text-[var(--color-text)] hover:bg-[var(--color-surface)]',
        link: 'text-sm text-[var(--color-text)] link-underline',
      },
      size: { sm: '', md: '', lg: '' },
    },
    compoundVariants: [
      { variant: [...solidVariants], size: 'sm', class: 'px-4 text-[0.6875rem]' },
      { variant: [...solidVariants], size: 'md', class: 'px-6 text-xs' },
      { variant: [...solidVariants], size: 'lg', class: 'px-8 py-4 text-xs' },
    ],
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export type ButtonVariantProps = VariantProps<typeof buttonVariants>
