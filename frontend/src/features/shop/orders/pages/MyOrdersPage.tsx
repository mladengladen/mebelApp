import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../../../components/ui/EmptyState'
import { Spinner } from '../../../../components/ui/Spinner'
import { useAuth } from '../../../../lib/auth/AuthContext'
import { apiFetch } from '../../../../lib/api/client'
import { formatMKD } from '../../../../lib/formatMKD'
import { listMyOrders, type OrderListItem } from '../api/ordersQueryApi'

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

export function MyOrdersPage() {
  const { t, i18n } = useTranslation(['orders', 'common'])
  const { user, authFetch, bootstrapping } = useAuth()
  const fetcher = user ? authFetch : apiFetch
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [orders, setOrders] = useState<OrderListItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)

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

  if (bootstrapping || orders === null) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  if (orders.length === 0) {
    return (
      <div className="animate-fade-up">
        <h1 className="mb-6 text-2xl font-semibold">{t('orders:title')}</h1>
        <EmptyState
          title={t('orders:emptyTitle')}
          description={user ? t('orders:emptyCustomer') : t('orders:emptyGuest')}
          action={
            <Link to="/articles" className="inline-flex min-h-11 items-center text-[var(--color-accent)]">
              {t('orders:browseArticles')}
            </Link>
          }
        />
        {error ? <p className="mt-4 text-sm text-[var(--color-danger)]">{error}</p> : null}
      </div>
    )
  }

  return (
    <div className="animate-fade-up space-y-6">
      <h1 className="text-2xl font-semibold">{t('orders:title')}</h1>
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
                  <p className="text-sm text-[var(--color-text-muted)]">{formatWhen(o.createdAt, locale)}</p>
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
    </div>
  )
}
