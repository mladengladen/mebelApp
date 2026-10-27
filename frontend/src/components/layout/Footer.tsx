import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../lib/auth/AuthContext'
import { usePublicSettings } from '../../hooks/usePublicSettings'
import { Wordmark } from './Wordmark'

const heading = 'eyebrow mb-5 text-[var(--color-inverse-muted)]'
// Read once per page load; the footer year does not need to tick over mid-session.
const year = new Date().getFullYear()
const link = 'inline-flex min-h-9 items-center text-sm text-[var(--color-inverse-text)] opacity-85 transition-opacity hover:opacity-100'

export function Footer() {
  const { t } = useTranslation('common')
  const { user } = useAuth()
  const settings = usePublicSettings()

  return (
    <footer className="mt-auto bg-[var(--color-inverse-bg)] text-[var(--color-inverse-text)]">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:py-24">
        <div className="max-w-sm space-y-5">
          <p className="text-[2rem]">
            <Wordmark />
          </p>
          <p className="font-display text-xl italic leading-snug text-[var(--color-inverse-muted)]">{t('footerTagline')}</p>
        </div>

        <nav aria-label={t('footerShop')}>
          <h2 className={heading}>{t('footerShop')}</h2>
          <ul className="space-y-1">
            <li>
              <Link to="/articles" className={link}>
                {t('articles')}
              </Link>
            </li>
            {user && user.role !== 'Admin' ? (
              <li>
                <Link to="/orders" className={link}>
                  {t('myOrders')}
                </Link>
              </li>
            ) : null}
            <li>
              <Link to={user ? '/profile' : '/login'} className={link}>
                {user ? t('profile') : t('login')}
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label={t('footerCare')}>
          <h2 className={heading}>{t('footerCare')}</h2>
          <ul className="space-y-1">
            <li>
              <Link to="/legal/terms" className={link}>
                {t('terms')}
              </Link>
            </li>
            <li>
              <Link to="/legal/returns" className={link}>
                {t('returns')}
              </Link>
            </li>
            <li>
              <Link to="/legal/privacy" className={link}>
                {t('privacy')}
              </Link>
            </li>
            <li>
              <Link to="/legal/cookies" className={link}>
                {t('cookies')}
              </Link>
            </li>
            <li>
              <button
                type="button"
                className={link}
                onClick={() => window.dispatchEvent(new Event('mebel:open-cookie-settings'))}
              >
                {t('cookieSettings')}
              </button>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className={heading}>{t('footerContact')}</h2>
          <address className="space-y-1 not-italic">
            {settings?.contactEmail ? (
              <p>
                <a href={`mailto:${settings.contactEmail}`} className={link}>
                  {settings.contactEmail}
                </a>
              </p>
            ) : null}
            {settings?.contactPhone ? (
              <p>
                <a href={`tel:${settings.contactPhone.replace(/\s+/g, '')}`} className={`${link} tabular-nums`}>
                  {settings.contactPhone}
                </a>
              </p>
            ) : null}
            {settings?.storeAddress ? <p className="pt-2 text-sm text-[var(--color-inverse-muted)]">{settings.storeAddress}</p> : null}
          </address>
        </div>
      </div>

      <div className="border-t border-[var(--color-inverse-border)]">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-[var(--color-inverse-muted)] md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {settings?.sellerCompanyName || 'Mebel'}. {t('footerRights')}
          </p>
          {settings?.sellerTaxNumber || settings?.sellerAddress ? (
            <p>
              {[settings.sellerTaxNumber ? `${t('footerTaxNumber')} ${settings.sellerTaxNumber}` : null, settings.sellerAddress || null]
                .filter(Boolean)
                .join(' · ')}
            </p>
          ) : null}
        </div>
      </div>
    </footer>
  )
}
