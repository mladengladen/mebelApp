import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { EmptyState } from '../../../components/ui/EmptyState'
import { useAuth } from '../../../lib/auth/AuthContext'
import { formatMKD } from '../../../lib/formatMKD'
import {
  articleDisplayName,
  getAnalysisSummary,
  type AnalysisSummary,
} from '../api/adminAnalyticsApi'

function defaultFromDate(): string {
  const d = new Date()
  d.setDate(d.getDate() - 29)
  return d.toISOString().slice(0, 10)
}

function defaultToDate(): string {
  return new Date().toISOString().slice(0, 10)
}

export function AdminAnalysisPage() {
  const { t, i18n } = useTranslation(['admin', 'orders'])
  const { authFetch } = useAuth()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [fromDate, setFromDate] = useState(defaultFromDate)
  const [toDate, setToDate] = useState(defaultToDate)
  const [applied, setApplied] = useState({ fromDate: defaultFromDate(), toDate: defaultToDate() })
  const [data, setData] = useState<AnalysisSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const res = await getAnalysisSummary(
          { fromDate: applied.fromDate || undefined, toDate: applied.toDate || undefined },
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
    setApplied({ fromDate, toDate })
  }

  const maxRevenue = useMemo(
    () => Math.max(1, ...(data?.revenueOverTime.map((p) => p.revenue) ?? [1])),
    [data],
  )

  const statusLabel = (status: number) => t(`orders:statuses.${status}`)

  return (
    <div className="animate-fade-up mx-auto max-w-4xl space-y-6">
      <div className="space-y-1">
        <Link to="/admin" className="text-sm text-[var(--color-accent)]">
          ← {t('admin:adminHome')}
        </Link>
        <h1 className="text-2xl font-semibold">{t('admin:analysisTitle')}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('admin:analysisHint')}</p>
      </div>

      <form className="grid gap-3 sm:grid-cols-3" onSubmit={onApply}>
        <label className="block space-y-1 text-sm">
          <span>{t('admin:fromDate')}</span>
          <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('admin:toDate')}</span>
          <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </label>
        <div className="flex items-end gap-2">
          <Button type="submit">{t('admin:applyFilters')}</Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              const from = defaultFromDate()
              const to = defaultToDate()
              setFromDate(from)
              setToDate(to)
              setApplied({ fromDate: from, toDate: to })
            }}
          >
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
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4">
              <p className="text-sm text-[var(--color-text-muted)]">{t('admin:totalOrders')}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{data.totalOrders}</p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4">
              <p className="text-sm text-[var(--color-text-muted)]">{t('admin:totalRevenue')}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {formatMKD(data.totalRevenue, locale)}
              </p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4">
              <p className="text-sm text-[var(--color-text-muted)]">{t('admin:totalUnitsSold')}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{data.totalUnitsSold}</p>
            </div>
          </div>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t('admin:revenueOverTime')}</h2>
            <ul className="space-y-2">
              {data.revenueOverTime.map((p) => (
                <li key={p.date} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm">
                  <span className="tabular-nums text-[var(--color-text-muted)]">{p.date}</span>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--color-surface)]">
                    <div
                      className="h-full rounded-full bg-[var(--color-accent)]"
                      style={{
                        width: p.revenue <= 0 ? '0%' : `${Math.max(2, (p.revenue / maxRevenue) * 100)}%`,
                      }}
                      aria-hidden
                    />
                  </div>
                  <span className="tabular-nums font-medium">{formatMKD(p.revenue, locale)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t('admin:ordersByStatus')}</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {data.ordersByStatus.map((row) => (
                <li
                  key={row.status}
                  className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-3 text-sm"
                >
                  <span>{statusLabel(row.status)}</span>
                  <span className="tabular-nums font-semibold">{row.count}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t('admin:bestSellers')}</h2>
            {data.bestSellingArticles.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">{t('admin:bestSellersEmpty')}</p>
            ) : (
              <>
                <ul className="grid gap-3 md:hidden">
                  {data.bestSellingArticles.map((a) => (
                    <li key={a.articleId} className="rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4 text-sm">
                      <p className="font-medium">{articleDisplayName(a, locale)}</p>
                      <p className="mt-1 text-[var(--color-text-muted)]">
                        {t('admin:unitsSold', { count: a.quantitySold })}
                      </p>
                      <p className="mt-1 font-semibold tabular-nums">{formatMKD(a.revenue, locale)}</p>
                    </li>
                  ))}
                </ul>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                        <th className="px-3 py-2 font-medium">{t('admin:articlesNav')}</th>
                        <th className="px-3 py-2 font-medium">{t('admin:totalUnitsSold')}</th>
                        <th className="px-3 py-2 font-medium">{t('admin:totalRevenue')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.bestSellingArticles.map((a) => (
                        <tr key={a.articleId} className="border-b border-[var(--color-border)]">
                          <td className="px-3 py-3 font-medium">{articleDisplayName(a, locale)}</td>
                          <td className="px-3 py-3 tabular-nums">{a.quantitySold}</td>
                          <td className="px-3 py-3 tabular-nums font-medium">
                            {formatMKD(a.revenue, locale)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t('admin:lowStockItems')}</h2>
            {data.lowStockItems.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">{t('admin:lowStockEmpty')}</p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)] rounded-[var(--radius-md)] border border-[var(--color-border)]">
                {data.lowStockItems.map((item) => (
                  <li key={item.variantId} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3 text-sm">
                    <div>
                      <p className="font-medium">{articleDisplayName(item, locale)}</p>
                      <p className="text-[var(--color-text-muted)]">{item.sku}</p>
                    </div>
                    <p className="tabular-nums text-[var(--color-accent)]">
                      {t('admin:stockLeft', { count: item.stock })}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
