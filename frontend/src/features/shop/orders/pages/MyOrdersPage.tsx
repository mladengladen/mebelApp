import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { EmptyState } from '../../../../components/ui/EmptyState'
import { Spinner } from '../../../../components/ui/Spinner'
import { useAuth } from '../../../../lib/auth/AuthContext'
import { apiFetch } from '../../../../lib/api/client'
import { formatMKD } from '../../../../lib/formatMKD'
import { formatStoreDateTime } from '../../../../lib/formatStoreDateTime'
import { listMyOrders, type OrderListItem } from '../api/ordersQueryApi'
import { listMyReturnRequests, type CustomerReturnRequest } from '../api/returnsApi'
import { ReturnRequestModal } from '../components/ReturnRequestModal'

const returnStatusKey: Record<number, string> = {
  1: 'Pending',
  2: 'Approved',
  3: 'Rejected',
  4: 'Completed',
}

export function MyOrdersPage() {
  const { t, i18n } = useTranslation(['orders', 'common'])
  const { user, authFetch, bootstrapping } = useAuth()
  const fetcher = user ? authFetch : apiFetch
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [orders, setOrders] = useState<OrderListItem[] | null>(null)
  const [returns, setReturns] = useState<CustomerReturnRequest[]>([])
  const [error, setError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const loadReturns = useCallback(async () => {
    if (!user) {
      setReturns([])
      return
    }
    try {
      setReturns(await listMyReturnRequests(authFetch))
    } catch {
      setReturns([])
    }
  }, [user, authFetch])

  useEffect(() => {
    if (bootstrapping) return
    let cancelled = false
    void (async () => {
      try {
        const list = await listMyOrders(fetcher)
        if (!cancelled) setOrders(list)
      } catch {
        if (!cancelled) {
          setOrders([])
          setError(t('orders:errors.generic'))
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [bootstrapping, fetcher, t])

  useEffect(() => {
    if (bootstrapping) return
    void loadReturns()
  }, [bootstrapping, loadReturns])

  if (bootstrapping || orders === null) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="animate-fade-up space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t('orders:title')}</h1>
        {user ? (
          <Button type="button" onClick={() => setModalOpen(true)}>
            {t('orders:returns.requestButton')}
          </Button>
        ) : null}
      </div>

      {orders.length === 0 ? (
        <EmptyState
          title={t('orders:emptyTitle')}
          description={user ? t('orders:emptyCustomer') : t('orders:emptyGuest')}
          action={
            <Link to="/articles" className="inline-flex min-h-11 items-center text-[var(--color-accent)]">
              {t('orders:browseArticles')}
            </Link>
          }
        />
      ) : (
        <ul className="grid gap-4">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                to={`/orders/${o.id}`}
                className="block rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4 transition hover:border-[var(--color-accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold tabular-nums">
                      {t('orders:orderNumber')} {o.orderNumber}
                    </p>
                    <p className="text-sm text-[var(--color-text-muted)]">
                      {formatStoreDateTime(o.createdAt, locale)}
                    </p>
                  </div>
                  <p className="text-sm font-medium">{t(`orders:statuses.${o.status}`)}</p>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-[var(--color-text-muted)]">
                    {t('orders:items')}: {o.itemCount}
                    {o.canCancel ? ` · ${t('orders:cancel')}` : null}
                  </span>
                  <span className="font-semibold tabular-nums">{formatMKD(o.total, locale)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {user ? (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">{t('orders:returns.myRequests')}</h2>
          {returns.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">{t('orders:returns.noRequests')}</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)] rounded-[var(--radius-md)] border border-[var(--color-border)]">
              {returns.map((r) => (
                <li key={r.id} className="space-y-1 px-4 py-3 text-sm">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-medium">
                      {r.orderNumber} · {r.articleName} × {r.quantity}
                    </p>
                    <p>{t(`orders:returns.statuses.${returnStatusKey[r.status] ?? 'Pending'}`)}</p>
                  </div>
                  <p className="text-[var(--color-text-muted)]">{formatStoreDateTime(r.createdAt, locale)}</p>
                  {r.adminNote ? (
                    <p className="text-[var(--color-text-muted)]">
                      {t('orders:returns.adminNote')}: {r.adminNote}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <p className="text-sm text-[var(--color-text-muted)]">{t('orders:returns.guestsCannot')}</p>
      )}

      {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}

      {user ? (
        <ReturnRequestModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          fetcher={authFetch}
          onCreated={() => void loadReturns()}
        />
      ) : null}
    </div>
  )
}
