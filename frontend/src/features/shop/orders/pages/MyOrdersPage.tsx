import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Seo } from '../../../../components/seo/Seo'
import { Alert } from '../../../../components/ui/Alert'
import { Button } from '../../../../components/ui/Button'
import { ButtonLink } from '../../../../components/ui/ButtonLink'
import { EmptyState } from '../../../../components/ui/EmptyState'
import { Spinner } from '../../../../components/ui/Spinner'
import { useAuth } from '../../../../lib/auth/AuthContext'
import { apiFetch } from '../../../../lib/api/client'
import { listMyOrders, type OrderListItem } from '../api/ordersQueryApi'
import { listMyReturnRequests, type CustomerReturnRequest } from '../api/returnsApi'
import { ReturnRequestModal } from '../components/ReturnRequestModal'
import { OrderListCard } from '../components/OrderListCard'
import { ReturnRequestList } from '../components/ReturnRequestList'

export function MyOrdersPage() {
  const { t } = useTranslation(['orders', 'common'])
  const { user, authFetch, bootstrapping } = useAuth()
  const fetcher = user ? authFetch : apiFetch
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
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="space-y-16">
      <Seo title={`${t('orders:title')} — Mebel`} />
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl space-y-4">
          <p className="eyebrow text-[var(--color-text-muted)]">{t('orders:eyebrowCustomer')}</p>
          <h1 className="display-heading text-[length:var(--text-4xl)]">{t('orders:title')}</h1>
          <p className="leading-relaxed text-[var(--color-text-soft)]">{t('orders:leadCustomer')}</p>
        </div>
        <Button type="button" variant="secondary" onClick={() => setModalOpen(true)}>
          {t('orders:returns.requestButton')}
        </Button>
      </header>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <section aria-labelledby="orders-list-title">
        <h2 id="orders-list-title" className="sr-only">
          {t('orders:title')}
        </h2>
        {orders.length === 0 ? (
          <EmptyState
            title={t('orders:emptyTitle')}
            description={t('orders:emptyCustomer')}
            action={<ButtonLink to="/articles" variant="secondary">{t('orders:browseArticles')}</ButtonLink>}
          />
        ) : (
          <ul className="border-t border-[var(--color-border)]">
            {orders.map((o) => (
              <li key={o.id}>
                <OrderListCard order={o} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="returns-title" className="space-y-6">
        <h2 id="returns-title" className="text-[length:var(--text-3xl)] leading-tight">
          {t('orders:returns.myRequests')}
        </h2>
        <ReturnRequestList returns={returns} />
      </section>

      <ReturnRequestModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        fetcher={authFetch}
        onCreated={() => void loadReturns()}
      />
    </div>
  )
}
