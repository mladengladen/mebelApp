import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Input } from '../../../components/ui/Input'
import { Select } from '../../../components/ui/Select'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import { formatMKD } from '../../../lib/formatMKD'
import { formatStoreDateTime } from '../../../lib/formatStoreDateTime'
import {
  listAdminOrders,
  type AdminOrderListItem,
} from '../api/adminOrdersApi'
import { AdminListToolbar } from '../components/AdminListToolbar'
import { AdminPage } from '../components/AdminPage'
import { AdminTableCard } from '../components/AdminTableCard'
import { Avatar } from '../components/Avatar'
import { StatusPill, type AdminStatusTone } from '../components/StatusPill'
import '../components/adminOps.css'

const PAGE_SIZE = 10

type StatusTab = 'all' | 1 | 2 | 3 | 4

function paymentTone(status: number): AdminStatusTone {
  if (status === 2) return 'green'
  if (status === 3) return 'red'
  return 'amber'
}

function orderTone(status: number): AdminStatusTone {
  if (status === 3) return 'green'
  if (status === 4) return 'grey'
  if (status === 2) return 'blue'
  return 'amber'
}

function customerParts(
  o: AdminOrderListItem,
  guestLabel: string,
): { name: string; email: string | null } {
  const label = o.customerLabel?.trim()
  if (!label) return { name: guestLabel, email: o.contactEmail ?? null }
  const paren = label.lastIndexOf(' (')
  if (paren > 0 && label.endsWith(')')) {
    return { name: label.slice(0, paren), email: label.slice(paren + 2, -1) }
  }
  if (label.includes('@')) return { name: guestLabel, email: label }
  return { name: label, email: o.contactEmail ?? null }
}

export function AdminOrdersPage() {
  const { t, i18n } = useTranslation(['admin', 'orders'])
  const { authFetch } = useAuth()
  const navigate = useNavigate()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'

  const [search, setSearch] = useState('')
  const [statusTab, setStatusTab] = useState<StatusTab>('all')
  const [paymentStatus, setPaymentStatus] = useState('')
  const [deliveryMethod, setDeliveryMethod] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)

  const [items, setItems] = useState<AdminOrderListItem[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [allCount, setAllCount] = useState(0)
  const [inProcessCount, setInProcessCount] = useState(0)
  const [processedCount, setProcessedCount] = useState(0)
  const [completedCount, setCompletedCount] = useState(0)
  const [canceledCount, setCanceledCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const onSearchChange = useCallback((value: string) => {
    setPage(1)
    setSearch(value.trim())
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const res = await listAdminOrders(
          {
            status: statusTab === 'all' ? '' : statusTab,
            paymentStatus: paymentStatus ? Number(paymentStatus) : '',
            deliveryMethod: deliveryMethod ? Number(deliveryMethod) : '',
            fromDate: fromDate || undefined,
            toDate: toDate || undefined,
            customer: search || undefined,
            page,
            pageSize: PAGE_SIZE,
          },
          authFetch,
        )
        if (!cancelled) {
          setItems(res.items)
          setTotalCount(res.totalCount)
          setAllCount(res.allCount)
          setInProcessCount(res.inProcessCount)
          setProcessedCount(res.processedCount)
          setCompletedCount(res.completedCount)
          setCanceledCount(res.canceledCount)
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
  }, [search, statusTab, paymentStatus, deliveryMethod, fromDate, toDate, page, authFetch, t])

  function clearFilters() {
    setSearch('')
    setPaymentStatus('')
    setDeliveryMethod('')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))

  return (
    <AdminPage title={t('admin:ordersTitle')} description={t('admin:ordersHint')}>
      <div className="admin-ops space-y-4">
        <AdminListToolbar
          search={search}
          onSearchChange={onSearchChange}
          placeholder={t('admin:searchOrders')}
          chips={[
            {
              id: 'all',
              label: t('admin:filterAll'),
              count: allCount,
              active: statusTab === 'all',
              onSelect: () => {
                setStatusTab('all')
                setPage(1)
              },
            },
            {
              id: '1',
              label: t('orders:statuses.1'),
              count: inProcessCount,
              active: statusTab === 1,
              onSelect: () => {
                setStatusTab(1)
                setPage(1)
              },
            },
            {
              id: '2',
              label: t('orders:statuses.2'),
              count: processedCount,
              active: statusTab === 2,
              onSelect: () => {
                setStatusTab(2)
                setPage(1)
              },
            },
            {
              id: '3',
              label: t('orders:statuses.3'),
              count: completedCount,
              active: statusTab === 3,
              onSelect: () => {
                setStatusTab(3)
                setPage(1)
              },
            },
            {
              id: '4',
              label: t('orders:statuses.4'),
              count: canceledCount,
              active: statusTab === 4,
              onSelect: () => {
                setStatusTab(4)
                setPage(1)
              },
            },
          ]}
        />

        <div className="admin-filter-row">
          <label className="admin-filter-row__field">
            <span>{t('orders:payment')}</span>
            <Select
              className="admin-filter-row__control"
              value={paymentStatus}
              onChange={(e) => {
                setPaymentStatus(e.target.value)
                setPage(1)
              }}
            >
              <option value="">{t('admin:filterAny')}</option>
              {[1, 2, 3].map((s) => (
                <option key={s} value={s}>
                  {t(`orders:paymentStatuses.${s}`)}
                </option>
              ))}
            </Select>
          </label>
          <label className="admin-filter-row__field">
            <span>{t('orders:delivery')}</span>
            <Select
              className="admin-filter-row__control"
              value={deliveryMethod}
              onChange={(e) => {
                setDeliveryMethod(e.target.value)
                setPage(1)
              }}
            >
              <option value="">{t('admin:filterAny')}</option>
              {[1, 2].map((s) => (
                <option key={s} value={s}>
                  {t(`orders:deliveryMethods.${s}`)}
                </option>
              ))}
            </Select>
          </label>
          <label className="admin-filter-row__field">
            <span>{t('admin:fromDate')}</span>
            <Input
              type="date"
              className="admin-filter-row__control"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value)
                setPage(1)
              }}
            />
          </label>
          <label className="admin-filter-row__field">
            <span>{t('admin:toDate')}</span>
            <Input
              type="date"
              className="admin-filter-row__control"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value)
                setPage(1)
              }}
            />
          </label>
          <div className="admin-filter-row__actions">
            <Button type="button" variant="secondary" className="h-11" onClick={clearFilters}>
              {t('admin:clearFilters')}
            </Button>
          </div>
        </div>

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
            <p className="admin-summary">{t('admin:ordersSummary', { count: totalCount })}</p>
            <AdminTableCard>
              <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                    <th className="px-4 py-3 font-medium">{t('admin:orderColumn')}</th>
                    <th className="px-4 py-3 font-medium">{t('admin:placedColumn')}</th>
                    <th className="px-4 py-3 font-medium">{t('admin:customerFilter')}</th>
                    <th className="px-4 py-3 font-medium">{t('admin:deliveryColumn')}</th>
                    <th className="px-4 py-3 font-medium">{t('orders:status')}</th>
                    <th className="px-4 py-3 font-medium">{t('admin:paymentColumn')}</th>
                    <th className="px-4 py-3 text-right font-medium">{t('admin:totalColumn')}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((o) => {
                    const customer = customerParts(o, t('admin:guestCustomer'))
                    return (
                      <tr
                        key={o.id}
                        className="admin-table-row border-b border-[var(--color-border)] last:border-0"
                        onClick={() => navigate(`/admin/orders/${o.id}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            navigate(`/admin/orders/${o.id}`)
                          }
                        }}
                        tabIndex={0}
                        role="link"
                      >
                        <td className="px-4 py-3">
                          <span className="admin-link-brown">{o.orderNumber}</span>
                        </td>
                        <td className="px-4 py-3 text-[var(--color-text-muted)]">
                          {formatStoreDateTime(o.createdAt, locale)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={customer.name} size={36} />
                            <div className="min-w-0">
                              <p className="font-medium">{customer.name}</p>
                              {customer.email ? (
                                <p className="truncate text-xs text-[var(--color-text-muted)]">
                                  {customer.email}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {t(`orders:deliveryMethods.${o.deliveryMethod}`)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill tone={orderTone(o.status)}>
                            {t(`orders:statuses.${o.status}`)}
                          </StatusPill>
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill tone={paymentTone(o.paymentStatus)}>
                            {t(`orders:paymentStatuses.${o.paymentStatus}`)}
                          </StatusPill>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatMKD(o.total, locale)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </AdminTableCard>

            {totalPages > 1 ? (
              <div className="flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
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
                  onClick={() => setPage((p) => p + 1)}
                >
                  {t('admin:nextPage')}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </AdminPage>
  )
}
