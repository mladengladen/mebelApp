import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Spinner } from '../../../../components/ui/Spinner'
import { apiFetch } from '../../../../lib/api/client'
import { cancelOrderByTracking, getOrderByTracking, type OrderDetail } from '../api/ordersQueryApi'
import { OrderDetailView } from '../components/OrderDetailView'

export function OrderTrackingPage() {
  const { token } = useParams()
  const { t } = useTranslation(['orders', 'common'])
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [cancelPending, setCancelPending] = useState(false)

  useEffect(() => {
    if (!token) {
      setNotFound(true)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const detail = await getOrderByTracking(token, apiFetch)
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
  }, [token])

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  if (notFound || !order || !token) {
    return (
      <div className="animate-fade-up space-y-4">
        <h1 className="text-2xl font-semibold">{t('orders:trackTitle')}</h1>
        <p role="alert">{t('orders:trackNotFound')}</p>
        <Link to="/orders" className="inline-flex min-h-11 items-center text-[var(--color-accent)]">
          {t('orders:title')}
        </Link>
      </div>
    )
  }

  return (
    <div className="animate-fade-up space-y-6">
      <h1 className="text-2xl font-semibold">{t('orders:trackTitle')}</h1>
      <OrderDetailView
        order={order}
        cancelPending={cancelPending}
        onCancel={async () => {
          setCancelPending(true)
          try {
            setOrder(await cancelOrderByTracking(token, apiFetch))
          } finally {
            setCancelPending(false)
          }
        }}
      />
    </div>
  )
}
