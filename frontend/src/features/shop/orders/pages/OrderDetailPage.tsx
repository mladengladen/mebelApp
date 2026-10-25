import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../../../../components/seo/Seo'
import { ButtonLink } from '../../../../components/ui/ButtonLink'
import { EmptyState } from '../../../../components/ui/EmptyState'
import { Icon } from '../../../../components/ui/Icon'
import { Spinner } from '../../../../components/ui/Spinner'
import { useAuth } from '../../../../lib/auth/AuthContext'
import { apiFetch } from '../../../../lib/api/client'
import { cancelMyOrder, getMyOrder, type OrderDetail } from '../api/ordersQueryApi'
import { OrderDetailView } from '../components/OrderDetailView'

export function OrderDetailPage() {
  const { id } = useParams()
  const orderId = Number(id)
  const { t } = useTranslation(['orders', 'common'])
  const { user, authFetch, bootstrapping } = useAuth()
  const fetcher = user ? authFetch : apiFetch
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [cancelPending, setCancelPending] = useState(false)

  useEffect(() => {
    if (bootstrapping || !Number.isFinite(orderId) || orderId <= 0) {
      if (!bootstrapping && (!Number.isFinite(orderId) || orderId <= 0)) {
        setNotFound(true)
        setLoading(false)
      }
      return
    }
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const detail = await getMyOrder(orderId, fetcher)
        if (!cancelled) setOrder(detail)
      } catch {
        if (!cancelled) setNotFound(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [orderId, fetcher, bootstrapping])

  if (bootstrapping || loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  if (notFound || !order) {
    return (
      <EmptyState
        title={t('orders:errors.OrderNotFound')}
        action={
          <ButtonLink to="/orders" variant="secondary">
            {t('orders:backToList')}
          </ButtonLink>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <Seo title={`${t('orders:orderNumber')} ${order.orderNumber} — Mebel`} />
      <Link
        to="/orders"
        className="eyebrow inline-flex min-h-11 items-center gap-2 text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
      >
        <Icon name="arrowLeft" size={16} />
        {t('orders:backToList')}
      </Link>
      <OrderDetailView
        order={order}
        cancelPending={cancelPending}
        onCancel={async () => {
          setCancelPending(true)
          try {
            setOrder(await cancelMyOrder(order.id, fetcher))
          } finally {
            setCancelPending(false)
          }
        }}
      />
    </div>
  )
}
