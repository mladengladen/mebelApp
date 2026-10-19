import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { EmptyState } from '../../../components/ui/EmptyState'
import { useAuth } from '../../../lib/auth/AuthContext'
import { formatStoreDateTime } from '../../../lib/formatStoreDateTime'
import { listAdminReturns, type AdminReturnListItem } from '../api/adminReturnsApi'

const statusOptions = [
  { value: '', labelKey: 'filterAny' },
  { value: '1', labelKey: 'returnStatusPending' },
  { value: '2', labelKey: 'returnStatusApproved' },
  { value: '3', labelKey: 'returnStatusRejected' },
  { value: '4', labelKey: 'returnStatusCompleted' },
] as const

export function AdminReturnsPage() {
  const { t, i18n } = useTranslation('admin')
  const { authFetch } = useAuth()
  const navigate = useNavigate()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [status, setStatus] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [customer, setCustomer] = useState('')
  const [applied, setApplied] = useState({ status: '', fromDate: '', toDate: '', customer: '', page: 1 })
  const [items, setItems] = useState<AdminReturnListItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const res = await listAdminReturns(
          {
            status: applied.status || undefined,
            fromDate: applied.fromDate || undefined,
            toDate: applied.toDate || undefined,
            customer: applied.customer || undefined,
            page: applied.page,
            pageSize: 24,
          },
          authFetch,
        )
        if (!cancelled) {
          setItems(res.items)
          setTotal(res.totalCount)
          setError(null)
        }
      } catch {
        if (!cancelled) setError(t('errors.returnsLoadFailed'))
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
    setApplied({ status, fromDate, toDate, customer: customer.trim(), page: 1 })
  }

  const pages = Math.max(1, Math.ceil(total / 24))
  const statusLabel = (s: number) =>
    t(
      s === 2
        ? 'returnStatusApproved'
        : s === 3
          ? 'returnStatusRejected'
          : s === 4
            ? 'returnStatusCompleted'
            : 'returnStatusPending',
    )

  function openDetail(id: number) {
    navigate(`/admin/returns/${id}`)
  }

  return (
    <div className="animate-fade-up mx-auto max-w-4xl space-y-6">
      <div className="space-y-1">
        <Link to="/admin" className="text-sm text-[var(--color-accent)]">
          ← {t('adminHome')}
        </Link>
        <h1 className="text-2xl font-semibold">{t('returnsTitle')}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('returnsHint')}</p>
      </div>

      <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={onApply}>
        <label className="block space-y-1 text-sm">
          <span>{t('returnStatus')}</span>
          <select
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {statusOptions.map((o) => (
              <option key={o.value || 'any'} value={o.value}>
                {t(o.labelKey)}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('fromDate')}</span>
          <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('toDate')}</span>
          <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('customerFilter')}</span>
          <Input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder={t('customerFilterHint')} />
        </label>
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit">{t('applyFilters')}</Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setStatus('')
              setFromDate('')
              setToDate('')
              setCustomer('')
              setApplied({ status: '', fromDate: '', toDate: '', customer: '', page: 1 })
            }}
          >
            {t('clearFilters')}
          </Button>
        </div>
      </form>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : error ? (
        <p className="text-[var(--color-danger)]">{error}</p>
      ) : items.length === 0 ? (
        <EmptyState title={t('returnsEmpty')} description={t('returnsEmptyHint')} />
      ) : (
        <>
          {/* Mobile: entire card is the link (same idea as Admin Orders) */}
          <ul className="grid gap-3 md:hidden">
            {items.map((r) => (
              <li key={r.id}>
                <Link
                  to={`/admin/returns/${r.id}`}
                  className="block rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4 transition hover:border-[var(--color-accent)]"
                >
                  <div className="flex justify-between gap-2">
                    <p className="font-semibold">
                      #{r.id} · {r.orderNumber}
                    </p>
                    <p className="text-sm">{statusLabel(r.status)}</p>
                  </div>
                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                    {formatStoreDateTime(r.createdAt, locale)}
                  </p>
                  <p className="mt-1 text-sm">{r.customerEmail}</p>
                  <p className="mt-1 text-sm">
                    {r.articleName} × {r.quantity}
                  </p>
                  <p className="mt-2 text-sm font-medium text-[var(--color-accent)]">{t('openReturn')}</p>
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                  <th className="px-3 py-2 font-medium">#</th>
                  <th className="px-3 py-2 font-medium">{t('ordersTitle')}</th>
                  <th className="px-3 py-2 font-medium">{t('customerFilter')}</th>
                  <th className="px-3 py-2 font-medium">{t('articlesNav')}</th>
                  <th className="px-3 py-2 font-medium">{t('returnStatus')}</th>
                  <th className="px-3 py-2 font-medium">{t('fromDate')}</th>
                  <th className="px-3 py-2 font-medium">
                    <span className="sr-only">{t('openReturn')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr
                    key={r.id}
                    className="cursor-pointer border-b border-[var(--color-border)] hover:bg-[var(--color-surface)]"
                    onClick={() => openDetail(r.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        openDetail(r.id)
                      }
                    }}
                    tabIndex={0}
                    role="link"
                    aria-label={`${t('openReturn')} #${r.id}`}
                  >
                    <td className="px-3 py-3">
                      <Link
                        to={`/admin/returns/${r.id}`}
                        className="font-medium text-[var(--color-accent)]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {r.id}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <Link
                        to={`/admin/returns/${r.id}`}
                        className="font-medium text-[var(--color-accent)] tabular-nums"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {r.orderNumber}
                      </Link>
                    </td>
                    <td className="px-3 py-3">{r.customerEmail}</td>
                    <td className="px-3 py-3">
                      {r.articleName} × {r.quantity}
                    </td>
                    <td className="px-3 py-3">{statusLabel(r.status)}</td>
                    <td className="px-3 py-3 text-[var(--color-text-muted)]">
                      {formatStoreDateTime(r.createdAt, locale)}
                    </td>
                    <td className="px-3 py-3">
                      <Link
                        to={`/admin/returns/${r.id}`}
                        className="font-medium text-[var(--color-accent)]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {t('openReturn')}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <Button
              type="button"
              variant="secondary"
              disabled={applied.page <= 1}
              onClick={() => setApplied((a) => ({ ...a, page: a.page - 1 }))}
            >
              {t('prevPage')}
            </Button>
            <span className="text-sm text-[var(--color-text-muted)]">
              {applied.page} / {pages}
            </span>
            <Button
              type="button"
              variant="secondary"
              disabled={applied.page >= pages}
              onClick={() => setApplied((a) => ({ ...a, page: a.page + 1 }))}
            >
              {t('nextPage')}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
