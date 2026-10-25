import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../../../../components/seo/Seo'
import { ButtonLink } from '../../../../components/ui/ButtonLink'
import { Icon } from '../../../../components/ui/Icon'
import { useAuth } from '../../../../lib/auth/AuthContext'

export function CheckoutConfirmationPage() {
  const { t } = useTranslation(['checkout', 'common'])
  const [params] = useSearchParams()
  const order = params.get('order')
  const { user } = useAuth()

  return (
    <div className="mx-auto max-w-2xl py-6 text-center lg:py-16">
      <Seo title={`${t('confirmationTitle')} — Mebel`} />
      <div className="animate-fade-up space-y-8">
        <span className="mx-auto inline-flex size-16 items-center justify-center rounded-full border border-[var(--color-text)]">
          <Icon name="check" size={28} />
        </span>
        <div className="space-y-4">
          <p className="eyebrow text-[var(--color-text-muted)]">{t('confirmationEyebrow')}</p>
          <h1 className="display-heading text-[length:var(--text-display)]">{t('confirmationTitle')}</h1>
          <p className="mx-auto max-w-md leading-relaxed text-[var(--color-text-soft)]">
            {user ? t('confirmationBody') : t('confirmationBodyGuest')}
          </p>
        </div>

        {order ? (
          <div className="mx-auto inline-flex flex-col items-center gap-2 border-y border-[var(--color-border)] px-10 py-6">
            <span className="eyebrow text-[var(--color-text-muted)]">{t('orderNumber')}</span>
            <strong className="font-display text-[2rem] font-medium tracking-wide lining-nums tabular-nums">{order}</strong>
          </div>
        ) : null}

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          {user ? (
            <ButtonLink to="/orders" size="lg">
              {t('common:myOrders')}
            </ButtonLink>
          ) : null}
          <ButtonLink to="/articles" variant={user ? 'secondary' : 'primary'} size="lg">
            {t('continueShopping')}
          </ButtonLink>
        </div>
      </div>

      {!user ? (
        <div className="animate-fade-up mt-16 rounded-[var(--radius-sm)] bg-[var(--color-surface)] p-8 text-left sm:flex sm:items-center sm:justify-between sm:gap-8">
          <div className="space-y-2">
            <h2 className="text-[1.5rem] leading-tight">{t('createAccountHint')}</h2>
            <p className="text-sm text-[var(--color-text-soft)]">{t('createAccountBody')}</p>
          </div>
          <ButtonLink to="/register" variant="secondary" className="mt-6 shrink-0 sm:mt-0">
            {t('createAccount')}
          </ButtonLink>
        </div>
      ) : null}
    </div>
  )
}
