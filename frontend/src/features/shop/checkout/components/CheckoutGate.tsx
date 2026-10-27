import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Icon } from '../../../../components/ui/Icon'
import { LoginForm } from '../../auth/components/LoginForm'

/**
 * Guests choose: continue as guest (left) or log in (right). After a login the checkout
 * page picks up the account and its default address by itself, so success needs no action.
 */
export function CheckoutGate({ onGuest }: { onGuest: () => void }) {
  const { t } = useTranslation(['checkout', 'auth'])

  return (
    <div className="space-y-12">
      <div className="space-y-4">
        <p className="eyebrow text-[var(--color-text-muted)]">{t('checkout:title')}</p>
        <h1 className="display-heading text-[length:var(--text-4xl)]">{t('checkout:gateTitle')}</h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
        <section aria-labelledby="gate-guest" className="flex flex-col rounded-[var(--radius-sm)] bg-[var(--color-surface)] p-6 sm:p-8 lg:p-12">
          <h2 id="gate-guest" className="text-[1.75rem] leading-tight">
            {t('checkout:guestContinue')}
          </h2>
          <p className="mt-4 max-w-sm leading-relaxed text-[var(--color-text-soft)]">{t('checkout:guestHint')}</p>
          <ul className="mt-8 space-y-3 text-sm text-[var(--color-text-soft)]">
            <li className="flex items-center gap-3">
              <Icon name="check" size={18} />
              {t('checkout:guestPerkTrack')}
            </li>
            <li className="flex items-center gap-3">
              <Icon name="check" size={18} />
              {t('checkout:guestPerkNoPassword')}
            </li>
          </ul>
          <div className="mt-10 lg:mt-auto lg:pt-10">
            <Button type="button" size="lg" className="w-full" onClick={onGuest}>
              {t('checkout:continueAsGuest')}
              <Icon name="arrowRight" size={16} />
            </Button>
          </div>
        </section>

        <section aria-labelledby="gate-login" className="rounded-[var(--radius-sm)] border border-[var(--color-border)] p-6 sm:p-8 lg:p-12">
          <h2 id="gate-login" className="text-[1.75rem] leading-tight">
            {t('auth:loginTitle')}
          </h2>
          <p className="mt-4 leading-relaxed text-[var(--color-text-soft)]">{t('checkout:loginHint')}</p>
          <div className="mt-8">
            <LoginForm onSuccess={() => undefined} />
          </div>
          <p className="mt-6 text-sm text-[var(--color-text-soft)]">
            {t('auth:noAccount')}{' '}
            <Link to="/register" className="font-medium text-[var(--color-text)] underline underline-offset-4">
              {t('auth:goRegister')}
            </Link>
          </p>
        </section>
      </div>
    </div>
  )
}
