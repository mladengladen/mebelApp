import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { EmptyState } from '../../../components/ui/EmptyState'
import { useAuth } from '../../../lib/auth/AuthContext'
import { formatMKD } from '../../../lib/formatMKD'
import {
  listAdminOrders,
  type AdminOrderListFilters,
  type AdminOrderListItem,
} from '../api/adminOrdersApi'

function formatWhen(iso: string, locale: string) {
  try {
    return new Intl.DateTimeFormat(locale === 'mk' ? 'mk-MK' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

const emptyFilters: AdminOrderListFilters = {
  status: '',
  paymentStatus: '',
  deliveryMethod: '',
  fromDate: '',
  toDate: '',
  customer: '',
  page: 1,
  pageSize: 24,
}

export function AdminOrdersPage() {
  const { t, i18n } = useTranslation(['admin', 'orders', 'common'])
  const { authFetch } = useAuth()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [filters, setFilters] = useState<AdminOrderListFilters>(emptyFilters)
  const [applied, setApplied] = useState<AdminOrderListFilters>(emptyFilters)
  const [items, setItems] = useState<AdminOrderListItem[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const res = await listAdminOrders(applied, authFetch)
        if (!cancelled) {
          setItems(res.items)
          setTotalCount(res.totalCount)
          setError(null)
        }
      } catch {
        if (!cancelled) {
          setItems([])
          setError(t('admin:errors.ordersLoadFailed'))
        }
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
    setApplied({ ...filters, page: 1 })
  }

  const page = applied.page ?? 1
  const pageSize = applied.pageSize ?? 24
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))

  return (
    <div className="animate-fade-up space-y-6">
      <div className="space-y-1">
        <Link to="/admin" className="text-sm text-[var(--color-accent)]">
          ← {t('admin:adminHome')}
        </Link>
        <h1 className="text-2xl font-semibold">{t('admin:ordersTitle')}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('admin:ordersHint')}</p>
      </div>

      <form
        className="grid gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4 sm:grid-cols-2 lg:grid-cols-3"
        onSubmit={onApply}
      >
        <label className="block space-y-1 text-sm">
          <span>{t('orders:status')}</span>
          <select
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value ? Number(e.target.value) : '' })}
          >
            <option value="">{t('admin:filterAny')}</option>
            {[1, 2, 3, 4].map((s) => (
              <option key={s} value={s}>
                {t(`orders:statuses.${s}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('orders:payment')}</span>
          <select
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3"
            value={filters.paymentStatus}
            onChange={(e) =>
              setFilters({ ...filters, paymentStatus: e.target.value ? Number(e.target.value) : '' })
            }
          >
            <option value="">{t('admin:filterAny')}</option>
            {[1, 2, 3].map((s) => (
              <option key={s} value={s}>
                {t(`orders:paymentStatuses.${s}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('orders:delivery')}</span>
          <select
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3"
            value={filters.deliveryMethod}
            onChange={(e) =>
              setFilters({ ...filters, deliveryMethod: e.target.value ? Number(e.target.value) : '' })
            }
          >
            <option value="">{t('admin:filterAny')}</option>
            {[1, 2].map((s) => (
              <option key={s} value={s}>
                {t(`orders:deliveryMethods.${s}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('admin:fromDate')}</span>
          <Input
            type="date"
            value={filters.fromDate ?? ''}
            onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })}
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('admin:toDate')}</span>
          <Input
            type="date"
            value={filters.toDate ?? ''}
            onChange={(e) => setFilters({ ...filters, toDate: e.target.value })}
          />
        </label>
        <label className="block space-y-1 text-sm sm:col-span-2 lg:col-span-1">
          <span>{t('admin:customerFilter')}</span>
          <Input
            value={filters.customer ?? ''}
            onChange={(e) => setFilters({ ...filters, customer: e.target.value })}
            placeholder={t('admin:customerFilterHint')}
          />
        </label>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
          <Button type="submit">{t('admin:applyFilters')}</Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setFilters(emptyFilters)
              setApplied(emptyFilters)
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
      ) : items.length === 0 ? (
        <EmptyState title={t('admin:ordersEmpty')} description={t('admin:ordersEmptyHint')} />
      ) : (
        <>
          <p className="text-sm text-[var(--color-text-muted)]">
            {t('admin:ordersCount', { count: totalCount })}
          </p>
          <ul className="grid gap-3 md:hidden">
            {items.map((o) => (
              <li key={o.id}>
                <Link
                  to={`/admin/orders/${o.id}`}
                  className="block rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4"
                >
                  <div className="flex justify-between gap-2">
                    <p className="font-semibold tabular-nums">{o.orderNumber}</p>
                    <p className="text-sm">{t(`orders:statuses.${o.status}`)}</p>
                  </div>
                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">{formatWhen(o.createdAt, locale)}</p>
                  <p className="mt-1 text-sm">{o.customerLabel ?? '—'}</p>
                  <p className="mt-2 font-semibold tabular-nums">{formatMKD(o.total, locale)}</p>
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                  <th className="px-3 py-2 font-medium">{t('orders:orderNumber')}</th>
                  <th className="px-3 py-2 font-medium">{t('orders:placedAt')}</th>
                  <th className="px-3 py-2 font-medium">{t('admin:customerFilter')}</th>
                  <th className="px-3 py-2 font-medium">{t('orders:status')}</th>
                  <th className="px-3 py-2 font-medium">{t('orders:payment')}</th>
                  <th className="px-3 py-2 font-medium">{t('orders:total')}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((o) => (
                  <tr key={o.id} className="border-b border-[var(--color-border)]">
                    <td className="px-3 py-3">
                      <Link to={`/admin/orders/${o.id}`} className="font-medium text-[var(--color-accent)] tabular-nums">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-[var(--color-text-muted)]">{formatWhen(o.createdAt, locale)}</td>
                    <td className="px-3 py-3">{o.customerLabel ?? '—'}</td>
                    <td className="px-3 py-3">{t(`orders:statuses.${o.status}`)}</td>
                    <td className="px-3 py-3">{t(`orders:paymentStatuses.${o.paymentStatus}`)}</td>
                    <td className="px-3 py-3 tabular-nums font-medium">{formatMKD(o.total, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 ? (
            <div className="flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setApplied({ ...applied, page: page - 1 })}
              >
                {t('admin:prevPage')}
              </Button>
              <span className="text-sm text-[var(--color-text-muted)]">
                {page} / {totalPages}
              </span>
              <Button
                type="button"
                variant="secondary"
                disabled={page >= totalPages}
                onClick={() => setApplied({ ...applied, page: page + 1 })}
              >
                {t('admin:nextPage')}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}
