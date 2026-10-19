import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export function AdminHomePage() {
  const { t } = useTranslation('admin')

  return (
    <div className="animate-fade-up mx-auto max-w-lg space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">{t('adminHomeTitle')}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('adminHomeHint')}</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          to="/admin/orders"
          className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-contrast)]"
        >
          {t('openOrders')}
        </Link>
        <Link
          to="/admin/settings"
          className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 text-sm font-semibold"
        >
          {t('openSettings')}
        </Link>
      </div>
    </div>
  )
}
