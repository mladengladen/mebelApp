import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import { formatMKD } from '../../../lib/formatMKD'
import { STORE_TIME_ZONE } from '../../../lib/formatStoreDateTime'
import {
  articleDisplayName,
  getAnalysisSummary,
  type AnalysisSummary,
} from '../api/adminAnalyticsApi'
import { AdminPage } from '../components/AdminPage'
import { AdminTableCard } from '../components/AdminTableCard'
import { ThumbCell } from '../components/ThumbCell'
import '../components/adminOps.css'

function monthBounds(): { from: string; to: string } {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()
  const from = new Date(y, m, 1)
  const to = new Date(y, m + 1, 0)
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return { from: iso(from), to: iso(to) }
}

function compactRevenue(n: number, locale: string): string {
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toLocaleString(locale === 'mk' ? 'mk-MK' : 'en-GB', { maximumFractionDigits: 1 })}m`
  }
  if (n >= 1000) {
    return `${(n / 1000).toLocaleString(locale === 'mk' ? 'mk-MK' : 'en-GB', { maximumFractionDigits: 1 })}k`
  }
  return n.toLocaleString(locale === 'mk' ? 'mk-MK' : 'en-GB', { maximumFractionDigits: 0 })
}

const STATUS_DOT: Record<number, string> = {
  1: '#B8860B',
  2: '#3A5F8A',
  3: '#2F5D3A',
  4: '#8C8478',
}

export function AdminAnalysisPage() {
  const { t, i18n } = useTranslation(['admin', 'orders'])
  const { authFetch } = useAuth()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const defaults = useMemo(() => monthBounds(), [])
  const [fromDate, setFromDate] = useState(defaults.from)
  const [toDate, setToDate] = useState(defaults.to)
  const [applied, setApplied] = useState(defaults)
  const [data, setData] = useState<AnalysisSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const res = await getAnalysisSummary(
          { fromDate: applied.from || undefined, toDate: applied.to || undefined },
          authFetch,
        )
        if (!cancelled) {
          setData(res)
          setError(null)
        }
      } catch {
        if (!cancelled) setError(t('admin:errors.analysisLoadFailed'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [applied, authFetch, t])

  function onApply(e: FormEvent) {
    e.preventDefault()
    setApplied({ from: fromDate, to: toDate })
  }

  function onClear() {
    const next = monthBounds()
    setFromDate(next.from)
    setToDate(next.to)
    setApplied(next)
  }

  const maxRevenue = useMemo(
    () => Math.max(1, ...(data?.revenueOverTime.map((p) => p.revenue) ?? [1])),
    [data],
  )

  const maxUnits = useMemo(
    () => Math.max(1, ...(data?.bestSellingArticles.map((a) => a.quantitySold) ?? [1])),
    [data],
  )

  return (
    <AdminPage
      title={t('admin:analysisTitle')}
      description={
        <>
          <p>{t('admin:analysisHint')}</p>
          <p>{t('admin:storeTimezoneNote', { tz: STORE_TIME_ZONE })}</p>
        </>
      }
    >
      <div className="admin-ops space-y-6">
        <form className="admin-filter-row" onSubmit={onApply}>
          <label className="admin-filter-row__field">
            <span>{t('admin:fromDate')}</span>
            <Input
              type="date"
              className="admin-filter-row__control"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </label>
          <label className="admin-filter-row__field">
            <span>{t('admin:toDate')}</span>
            <Input
              type="date"
              className="admin-filter-row__control"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </label>
          <div className="admin-filter-row__actions">
            <Button type="submit" className="h-11">
              {t('admin:applyFilters')}
            </Button>
            <Button type="button" variant="secondary" className="h-11" onClick={onClear}>
              {t('admin:clearFilters')}
            </Button>
          </div>
        </form>

        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ) : error ? (
          <p className="text-sm text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        ) : !data ? (
          <EmptyState title={t('admin:analysisEmpty')} description={t('admin:analysisEmptyHint')} />
        ) : (
          <>
            <div className="admin-kpi-grid">
              <div className="admin-kpi">
                <p className="admin-kpi__label">{t('admin:totalOrders')}</p>
                <p className="admin-kpi__value">{data.totalOrders}</p>
              </div>
              <div className="admin-kpi">
                <p className="admin-kpi__label">{t('admin:totalRevenue')}</p>
                <p className="admin-kpi__value">{formatMKD(data.totalRevenue, locale)}</p>
              </div>
              <div className="admin-kpi">
                <p className="admin-kpi__label">{t('admin:totalUnitsSold')}</p>
                <p className="admin-kpi__value">{data.totalUnitsSold}</p>
              </div>
            </div>

            <section className="space-y-3">
              <h2 className="text-lg font-semibold">{t('admin:revenueOverTime')}</h2>
              <AdminTableCard scroll={false} className="p-4">
                <div className="admin-revenue-chart" role="img" aria-label={t('admin:revenueOverTime')}>
                  {data.revenueOverTime.map((p) => {
                    const ratio = p.revenue / maxRevenue
                    const peak = ratio >= 0.9
                    const day = p.date.slice(8)
                    const height = `${Math.max(4, ratio * 140)}px`
                    return (
                      <div key={p.date} className="admin-revenue-chart__col" title={formatMKD(p.revenue, locale)}>
                        <span className="admin-revenue-chart__value">
                          {p.revenue > 0 ? compactRevenue(p.revenue, locale) : ''}
                        </span>
                        <div
                          className={
                            peak ? 'admin-revenue-chart__bar admin-revenue-chart__bar--peak' : 'admin-revenue-chart__bar'
                          }
                          style={{ height }}
                        />
                        <span className="admin-revenue-chart__day">{day}</span>
                      </div>
                    )
                  })}
                </div>
              </AdminTableCard>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-semibold">{t('admin:ordersByStatus')}</h2>
              <div className="admin-status-cards">
                {data.ordersByStatus.map((row) => (
                  <div key={row.status} className="admin-status-card">
                    <span
                      className="admin-status-card__dot"
                      style={{ background: STATUS_DOT[row.status] ?? '#8C8478' }}
                      aria-hidden
                    />
                    <div>
                      <p className="admin-status-card__label">{t(`orders:statuses.${row.status}`)}</p>
                      <p className="admin-status-card__count">{row.count}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-semibold">{t('admin:bestSellers')}</h2>
              {data.bestSellingArticles.length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)]">{t('admin:bestSellersEmpty')}</p>
              ) : (
                <AdminTableCard>
                  <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                        <th className="px-4 py-3 font-medium">{t('admin:articlesNav')}</th>
                        <th className="px-4 py-3 font-medium">{t('admin:totalUnitsSold')}</th>
                        <th className="px-4 py-3 font-medium">{t('admin:bestSellerShare')}</th>
                        <th className="px-4 py-3 text-right font-medium">{t('admin:bestSellerRevenue')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.bestSellingArticles.map((a) => {
                        const name = articleDisplayName(a, locale)
                        const share = Math.round((a.quantitySold / maxUnits) * 100)
                        return (
                          <tr key={a.articleId} className="border-b border-[var(--color-border)] last:border-0">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <ThumbCell src={a.thumbUrl} alt="" />
                                <span className="font-medium">{name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 tabular-nums">{a.quantitySold}</td>
                            <td className="px-4 py-3">
                              <div className="flex min-w-[8rem] items-center gap-2">
                                <div className="admin-share-bar flex-1">
                                  <div className="admin-share-bar__fill" style={{ width: `${share}%` }} />
                                </div>
                                <span className="w-8 text-xs tabular-nums text-[var(--color-text-muted)]">
                                  {share}%
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right font-semibold tabular-nums">
                              {formatMKD(a.revenue, locale)}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </AdminTableCard>
              )}
            </section>
          </>
        )}
      </div>
    </AdminPage>
  )
}
