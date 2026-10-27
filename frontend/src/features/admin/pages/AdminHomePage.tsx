import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import { formatMKD } from '../../../lib/formatMKD'
import {
  getDashboardSummary,
  openHangfireDashboard,
  type DashboardSummary,
} from '../api/adminAnalyticsApi'

const links = [
  { to: '/admin/analysis', key: 'openAnalysis' },
  { to: '/admin/orders', key: 'openOrders' },
  { to: '/admin/returns', key: 'openReturns' },
  { to: '/admin/users', key: 'openUsers' },
  { to: '/admin/articles', key: 'openArticles' },
  { to: '/admin/categories', key: 'openCategories' },
  { to: '/admin/colors', key: 'openColors' },
  { to: '/admin/materials', key: 'openMaterials' },
  { to: '/admin/fabrics', key: 'openFabrics' },
  { to: '/admin/promotions', key: 'openPromotions' },
  { to: '/admin/settings', key: 'openSettings' },
  { to: '/admin/settlements', key: 'openSettlements' },
] as const

export function AdminHomePage() {
  const { t, i18n } = useTranslation('admin')
  const { authFetch } = useAuth()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [dash, setDash] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [jobsError, setJobsError] = useState<string | null>(null)
  const [jobsBusy, setJobsBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const data = await getDashboardSummary(authFetch)
        if (!cancelled) {
          setDash(data)
          setError(null)
        }
      } catch {
        if (!cancelled) setError(t('admin:errors.dashboardLoadFailed'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [authFetch, t])

  async function onOpenJobs() {
    setJobsBusy(true)
    setJobsError(null)
    try {
      await openHangfireDashboard(authFetch)
    } catch (err) {
      const code = (err as { code?: string }).code
      setJobsError(
        t(`admin:errors.${code ?? 'jobsOpenFailed'}`, {
          defaultValue: t('admin:errors.jobsOpenFailed'),
        }),
      )
    } finally {
      setJobsBusy(false)
    }
  }

  return (
    <div className="animate-fade-up mx-auto max-w-4xl space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">{t('admin:adminHomeTitle')}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('admin:adminHomeHint')}</p>
      </div>

      <section className="space-y-3" aria-labelledby="dashboard-preview">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="dashboard-preview" className="text-lg font-semibold">
            {t('admin:dashboardTitle')}
          </h2>
          <Link to="/admin/analysis" className="text-sm font-medium text-[var(--color-accent)]">
            {t('admin:openAnalysis')}
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : error ? (
          <p className="text-sm text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        ) : dash ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4">
                <p className="text-sm text-[var(--color-text-muted)]">{t('admin:ordersToday')}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{dash.ordersToday}</p>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">{dash.storeDate}</p>
              </div>
              <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4">
                <p className="text-sm text-[var(--color-text-muted)]">{t('admin:revenueToday')}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {formatMKD(dash.revenueToday, locale)}
                </p>
              </div>
            </div>
          </>
        ) : null}
      </section>

      <section className="space-y-3" aria-labelledby="admin-links">
        <h2 id="admin-links" className="text-lg font-semibold">
          {t('admin:adminSections')}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 text-sm font-semibold hover:bg-[var(--color-surface)]"
            >
              {t(`admin:${l.key}`)}
            </Link>
          ))}
          <button
            type="button"
            disabled={jobsBusy}
            onClick={() => void onOpenJobs()}
            className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 text-sm font-semibold hover:bg-[var(--color-surface)] disabled:opacity-60"
          >
            {jobsBusy ? t('admin:openingJobs') : t('admin:openJobs')}
          </button>
        </div>
        {jobsError ? (
          <p className="text-sm text-[var(--color-danger)]" role="alert">
            {jobsError}
          </p>
        ) : null}
      </section>
    </div>
  )
}
