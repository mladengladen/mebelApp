import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import { formatStoreDateTime } from '../../../lib/formatStoreDateTime'
import { listAdminReturns, type AdminReturnListItem } from '../api/adminReturnsApi'
import { AdminListToolbar } from '../components/AdminListToolbar'
import { AdminPage } from '../components/AdminPage'
import { AdminTableCard } from '../components/AdminTableCard'
import { Avatar } from '../components/Avatar'
import { StatusPill, type AdminStatusTone } from '../components/StatusPill'
import '../components/adminOps.css'

const PAGE_SIZE = 10

type StatusTab = 'all' | 1 | 2 | 3 | 4

function returnTone(status: number): AdminStatusTone {
  if (status === 2) return 'blue'
  if (status === 3) return 'red'
  if (status === 4) return 'green'
  return 'amber'
}

function statusLabelKey(s: number): string {
  if (s === 2) return 'returnStatusApproved'
  if (s === 3) return 'returnStatusRejected'
  if (s === 4) return 'returnStatusCompleted'
  return 'returnStatusPending'
}

export function AdminReturnsPage() {
  const { t, i18n } = useTranslation('admin')
  const { authFetch } = useAuth()
  const navigate = useNavigate()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'

  const [search, setSearch] = useState('')
  const [statusTab, setStatusTab] = useState<StatusTab>('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)

  const [items, setItems] = useState<AdminReturnListItem[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [allCount, setAllCount] = useState(0)
  const [pendingCount, setPendingCount] = useState(0)
  const [approvedCount, setApprovedCount] = useState(0)
  const [rejectedCount, setRejectedCount] = useState(0)
  const [completedCount, setCompletedCount] = useState(0)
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
        const res = await listAdminReturns(
          {
            status: statusTab === 'all' ? undefined : String(statusTab),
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
          setPendingCount(res.pendingCount)
          setApprovedCount(res.approvedCount)
          setRejectedCount(res.rejectedCount)
          setCompletedCount(res.completedCount)
          setError(null)
        }
      } catch {
        if (!cancelled) {
          setItems([])
          setError(t('errors.returnsLoadFailed'))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [search, statusTab, fromDate, toDate, page, authFetch, t])

  function clearFilters() {
    setSearch('')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))

  return (
    <AdminPage title={t('returnsTitle')} description={t('returnsHint')}>
      <div className="admin-ops space-y-4">
        <AdminListToolbar
          search={search}
          onSearchChange={onSearchChange}
          placeholder={t('searchReturns')}
          chips={[
            {
              id: 'all',
              label: t('filterAll'),
              count: allCount,
              active: statusTab === 'all',
              onSelect: () => {
                setStatusTab('all')
                setPage(1)
              },
            },
            {
              id: '1',
              label: t('returnStatusPending'),
              count: pendingCount,
              active: statusTab === 1,
              onSelect: () => {
                setStatusTab(1)
                setPage(1)
              },
            },
            {
              id: '2',
              label: t('returnStatusApproved'),
              count: approvedCount,
              active: statusTab === 2,
              onSelect: () => {
                setStatusTab(2)
                setPage(1)
              },
            },
            {
              id: '3',
              label: t('returnStatusRejected'),
              count: rejectedCount,
              active: statusTab === 3,
              onSelect: () => {
                setStatusTab(3)
                setPage(1)
              },
            },
            {
              id: '4',
              label: t('returnStatusCompleted'),
              count: completedCount,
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
            <span>{t('fromDate')}</span>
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
            <span>{t('toDate')}</span>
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
              {t('clearFilters')}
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
          <EmptyState title={t('returnsEmpty')} description={t('returnsEmptyHint')} />
        ) : (
          <>
            <p className="admin-summary">{t('returnsSummary', { count: totalCount })}</p>
            <AdminTableCard>
              <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                    <th className="px-4 py-3 font-medium">{t('orderColumn')}</th>
                    <th className="px-4 py-3 font-medium">{t('placedColumn')}</th>
                    <th className="px-4 py-3 font-medium">{t('customerFilter')}</th>
                    <th className="px-4 py-3 font-medium">{t('articlesNav')}</th>
                    <th className="px-4 py-3 font-medium">{t('returnQty')}</th>
                    <th className="px-4 py-3 font-medium">{t('returnStatus')}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr
                      key={r.id}
                      className="admin-table-row border-b border-[var(--color-border)] last:border-0"
                      onClick={() => navigate(`/admin/returns/${r.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          navigate(`/admin/returns/${r.id}`)
                        }
                      }}
                      tabIndex={0}
                      role="link"
                    >
                      <td className="px-4 py-3">
                        <span className="admin-link-brown">{r.orderNumber}</span>
                      </td>
                      <td className="px-4 py-3 text-[var(--color-text-muted)]">
                        {formatStoreDateTime(r.createdAt, locale)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={r.customerEmail} size={36} />
                          <span className="truncate font-medium">{r.customerEmail}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">{r.articleName}</td>
                      <td className="px-4 py-3 tabular-nums">{r.quantity}</td>
                      <td className="px-4 py-3">
                        <StatusPill tone={returnTone(r.status)}>{t(statusLabelKey(r.status))}</StatusPill>
                      </td>
                    </tr>
                  ))}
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
                  {t('prevPage')}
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
                  {t('nextPage')}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </AdminPage>
  )
}
