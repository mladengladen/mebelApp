import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export function Footer() {
  const { t } = useTranslation('common')
  return (
    <footer className="mt-auto border-t border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-lg font-bold">Mebel</p>
          <p className="mt-1 max-w-sm text-sm text-[var(--color-text-muted)]">{t('footerTagline')}</p>
        </div>
        <nav className="flex flex-wrap gap-4 text-sm" aria-label="Legal">
          <Link to="/legal/privacy">{t('privacy')}</Link>
          <Link to="/legal/cookies">{t('cookies')}</Link>
          <Link to="/legal/terms">{t('terms')}</Link>
          <Link to="/legal/returns">{t('returns')}</Link>
          <button
            type="button"
            className="text-left underline-offset-2 hover:underline"
            onClick={() => window.dispatchEvent(new Event('mebel:open-cookie-settings'))}
          >
            {t('cookieSettings')}
          </button>
        </nav>
      </div>
    </footer>
  )
}
