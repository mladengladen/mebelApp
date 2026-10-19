import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

const links = [
  { to: '/admin/orders', key: 'openOrders' },
  { to: '/admin/returns', key: 'openReturns' },
  { to: '/admin/articles', key: 'openArticles' },
  { to: '/admin/categories', key: 'openCategories' },
  { to: '/admin/colors', key: 'openColors' },
  { to: '/admin/sizes', key: 'openSizes' },
  { to: '/admin/angles', key: 'openAngles' },
  { to: '/admin/promotions', key: 'openPromotions' },
  { to: '/admin/settings', key: 'openSettings' },
] as const

export function AdminHomePage() {
  const { t } = useTranslation('admin')

  return (
    <div className="animate-fade-up mx-auto max-w-lg space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">{t('adminHomeTitle')}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('adminHomeHint')}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {links.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 text-sm font-semibold hover:bg-[var(--color-surface)]"
          >
            {t(l.key)}
          </Link>
        ))}
      </div>
    </div>
  )
}
