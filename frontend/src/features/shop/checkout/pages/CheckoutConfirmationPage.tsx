import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../../../lib/auth/AuthContext'

export function CheckoutConfirmationPage() {
  const { t } = useTranslation(['checkout', 'common'])
  const [params] = useSearchParams()
  const order = params.get('order')
  const { user } = useAuth()

  return (
    <div className="animate-fade-up mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-semibold">{t('confirmationTitle')}</h1>
      {order ? (
        <p className="text-lg">
          {t('orderNumber')}: <strong className="tabular-nums">{order}</strong>
        </p>
      ) : null}
      <p className="text-[var(--color-text-muted)]">{t('confirmationBody')}</p>
      {!user ? (
        <p>
          {t('createAccountHint')}{' '}
          <Link to="/register" className="text-[var(--color-accent)]">
            {t('createAccount')}
          </Link>
        </p>
      ) : null}
      <div className="flex flex-wrap gap-4">
        <Link to="/orders" className="inline-flex min-h-11 items-center text-[var(--color-accent)]">
          {t('common:myOrders')}
        </Link>
        <Link to="/" className="inline-flex min-h-11 items-center">
          {t('backHome')}
        </Link>
      </div>
    </div>
  )
}
