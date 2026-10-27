import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * Frame for the account pages: the form on the left and a quiet editorial photo on the
 * right (desktop only), so login and registration feel part of the shop.
 */
export function AuthLayout({
  eyebrow,
  title,
  lead,
  children,
  footer,
}: {
  eyebrow?: string
  title: string
  lead?: ReactNode
  children?: ReactNode
  footer?: ReactNode
}) {
  const { t } = useTranslation('auth')

  return (
    <div className="grid items-stretch gap-12 lg:grid-cols-2 lg:gap-20">
      <div className="mx-auto flex w-full max-w-md flex-col justify-center py-4 lg:py-12">
        <div className="animate-fade-up space-y-4">
          <p className="eyebrow text-[var(--color-text-muted)]">{eyebrow ?? t('accountEyebrow')}</p>
          <h1 className="display-heading text-[length:var(--text-4xl)]">{title}</h1>
          {lead ? <p className="leading-relaxed text-[var(--color-text-soft)]">{lead}</p> : null}
        </div>
        {children ? <div className="mt-10">{children}</div> : null}
        {footer ? <div className="mt-10 border-t border-[var(--color-border)] pt-6 text-sm text-[var(--color-text-soft)]">{footer}</div> : null}
      </div>

      <div className="relative hidden min-h-[36rem] overflow-hidden rounded-[var(--radius-sm)] bg-[var(--color-inverse-bg)] lg:block">
        <img
          src="/images/editorial-dining-1400.webp"
          alt=""
          width={1400}
          height={1050}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[var(--color-image-scrim)] via-transparent to-transparent" />
        <p className="display-heading absolute inset-x-10 bottom-10 max-w-sm text-[1.75rem] italic text-[var(--color-inverse-text)]">
          {t('asideQuote')}
        </p>
      </div>
    </div>
  )
}
