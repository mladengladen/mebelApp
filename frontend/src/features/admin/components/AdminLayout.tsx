import { Suspense, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../../components/ui/Icon'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import { openHangfireDashboard } from '../api/adminAnalyticsApi'

const groups = [
  {
    key: 'navGroupOverview',
    links: [
      { to: '/admin', key: 'dashboardNav', end: true },
      { to: '/admin/analysis', key: 'analysisNav' },
    ],
  },
  {
    key: 'navGroupSales',
    links: [
      { to: '/admin/orders', key: 'ordersNav' },
      { to: '/admin/returns', key: 'returnsNav' },
      { to: '/admin/users', key: 'usersNav' },
    ],
  },
  {
    key: 'navGroupCatalog',
    links: [
      { to: '/admin/articles', key: 'articlesNav' },
      { to: '/admin/categories', key: 'categoriesNav' },
      { to: '/admin/promotions', key: 'promotionsNav' },
      { to: '/admin/colors', key: 'colorsNav' },
      { to: '/admin/materials', key: 'materialsNav' },
      { to: '/admin/fabric-materials', key: 'fabricMaterialsNav' },
      { to: '/admin/fabrics', key: 'fabricsNav' },
    ],
  },
  {
    key: 'navGroupShop',
    links: [
      { to: '/admin/settlements', key: 'settlementsNav' },
      { to: '/admin/settings', key: 'settings' },
    ],
  },
] as const

const item =
  'flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-[var(--radius-md)] px-3 text-sm text-[var(--color-text-soft)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text)] aria-[current=page]:bg-[var(--color-surface)] aria-[current=page]:font-semibold aria-[current=page]:text-[var(--color-text)]'

/** Admin frame: a sidebar on desktop, a scrollable tab row on phones and tablets. */
export function AdminLayout() {
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const [jobsBusy, setJobsBusy] = useState(false)

  async function onOpenJobs() {
    if (jobsBusy) return
    setJobsBusy(true)
    try {
      await openHangfireDashboard(authFetch)
    } catch {
      /* the dashboard page surfaces Hangfire errors; the sidebar link is best-effort */
    } finally {
      setJobsBusy(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[13.5rem_1fr] lg:gap-12">
      <aside className="min-w-0 lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start">
        <p className="eyebrow mb-4 hidden px-3 text-[var(--color-text-muted)] lg:block">{t('adminHome')}</p>
        <nav
          aria-label={t('adminNav')}
          className="-mx-[var(--gutter)] flex gap-1 overflow-x-auto px-[var(--gutter)] pb-2 lg:mx-0 lg:flex-col lg:gap-6 lg:overflow-visible lg:px-0"
        >
          {groups.map((group) => (
            <div key={group.key} className="flex gap-1 lg:flex-col">
              <p className="eyebrow hidden px-3 pb-1 text-[var(--color-text-muted)] lg:block">{t(group.key)}</p>
              {group.links.map((l) => (
                <NavLink key={l.to} to={l.to} end={'end' in l ? l.end : false} className={item}>
                  {t(l.key)}
                </NavLink>
              ))}
            </div>
          ))}
          <button type="button" className={`${item} gap-2`} disabled={jobsBusy} onClick={() => void onOpenJobs()}>
            {t('jobsNav')}
            <Icon name="external" size={14} />
          </button>
        </nav>
      </aside>
      <div className="min-w-0">
        <Suspense
          fallback={
            <div className="flex justify-center py-16">
              <Spinner />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </div>
    </div>
  )
}
