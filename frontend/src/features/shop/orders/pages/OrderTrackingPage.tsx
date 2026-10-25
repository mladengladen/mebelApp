import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../../../../components/seo/Seo'
import { ButtonLink } from '../../../../components/ui/ButtonLink'
import { EmptyState } from '../../../../components/ui/EmptyState'
import { Spinner } from '../../../../components/ui/Spinner'
import { apiFetch } from '../../../../lib/api/client'
import { useAuth } from '../../../../lib/auth/AuthContext'
import { cancelOrderByTracking, getOrderByTracking, type OrderDetail } from '../api/ordersQueryApi'
import { OrderDetailView } from '../components/OrderDetailView'

export function OrderTrackingPage() {
  const { token } = useParams()
  const { t } = useTranslation(['orders', 'common'])
  const { user } = useAuth()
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
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  if (notFound || !order || !token) {
    return (
      <>
        <Seo title={`${t('orders:trackTitle')} — Mebel`} />
        <EmptyState
          title={t('orders:trackTitle')}
          description={t('orders:trackNotFound')}
          action={
            user ? (
              <ButtonLink to="/orders" variant="secondary">
                {t('orders:title')}
              </ButtonLink>
            ) : (
              <ButtonLink to="/articles" variant="secondary">
                {t('orders:browseArticles')}
              </ButtonLink>
            )
          }
        />
      </>
    )
  }

  return (
    <div>
      <Seo title={`${t('orders:trackTitle')} — Mebel`} />
      <OrderDetailView
        eyebrow={t('orders:trackTitle')}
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
