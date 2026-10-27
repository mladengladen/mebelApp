import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Modal } from '../../../components/ui/Modal'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import { formatMKD } from '../../../lib/formatMKD'
import { formatStoreDateTime } from '../../../lib/formatStoreDateTime'
import {
  changeAdminOrderStatus,
  getAdminOrder,
  type AdminOrderDetail,
} from '../api/adminOrdersApi'
import { OrderItemOptions } from '../../shop/orders/components/OrderItemOptions'

export function AdminOrderDetailPage() {
  const { id } = useParams()
  const orderId = Number(id)
  const { t, i18n } = useTranslation(['admin', 'orders', 'common'])
  const { authFetch } = useAuth()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [order, setOrder] = useState<AdminOrderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [pendingStatus, setPendingStatus] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!Number.isFinite(orderId) || orderId <= 0) {
      setNotFound(true)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const detail = await getAdminOrder(orderId, authFetch)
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
  }, [orderId, authFetch])

  async function confirmStatusChange() {
    if (!order || pendingStatus == null) return
    setSaving(true)
    setError(null)
    try {
      setOrder(await changeAdminOrderStatus(order.id, pendingStatus, note, authFetch))
      setPendingStatus(null)
      setNote('')
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(
        t(`admin:errors.${code ?? 'generic'}`, {
          defaultValue: t('admin:errors.statusFailed'),
        }),
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  if (notFound || !order) {
    return (
      <div className="space-y-4">
        <p role="alert">{t('orders:errors.OrderNotFound')}</p>
        <Link to="/admin/orders" className="text-[var(--color-accent)]">
          {t('admin:backToOrders')}
        </Link>
      </div>
    )
  }

  const address = [
    [order.shipFirstName, order.shipLastName].filter(Boolean).join(' '),
    order.shipSettlement,
    [order.shipStreet, order.shipStreetNumber].filter(Boolean).join(' '),
    order.shipBuildingNumber,
    order.shipBlockEntrance,
    order.shipApartment,
  ].filter(Boolean)

  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
      <Link to="/admin/orders" className="inline-flex min-h-11 items-center text-sm text-[var(--color-accent)]">
        ← {t('admin:backToOrders')}
      </Link>

      <header className="space-y-1">
        <p className="text-sm text-[var(--color-text-muted)]">
          {t('orders:placedAt')}: {formatStoreDateTime(order.createdAt, locale)}
        </p>
        <h1 className="text-2xl font-semibold tabular-nums">
          {t('orders:orderNumber')} {order.orderNumber}
        </h1>
        <p className="text-sm">
          {t('orders:status')}: <strong>{t(`orders:statuses.${order.status}`)}</strong>
          {' · '}
          {t('orders:payment')}: {t(`orders:paymentStatuses.${order.paymentStatus}`)} (
          {t(`orders:paymentMethods.${order.paymentMethod}`)})
          {' · '}
          {t('orders:delivery')}: {t(`orders:deliveryMethods.${order.deliveryMethod}`)}
        </p>
        {order.customerLabel ? (
          <p className="text-sm">
            {t('admin:customerFilter')}: {order.customerLabel}
          </p>
        ) : null}
      </header>

      {(order.contactEmail || order.contactPhone) && (
        <section className="space-y-1 text-sm">
          <h2 className="font-medium">{t('orders:contact')}</h2>
          {order.contactEmail ? <p>{order.contactEmail}</p> : null}
          {order.contactPhone ? <p className="tabular-nums">{order.contactPhone}</p> : null}
        </section>
      )}

      {order.deliveryMethod === 2 && address.length > 0 ? (
        <section className="space-y-1 text-sm">
          <h2 className="font-medium">{t('orders:shipTo')}</h2>
          {address.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="font-medium">{t('orders:items')}</h2>
        <ul className="divide-y divide-[var(--color-border)] rounded-[var(--radius-md)] border border-[var(--color-border)]">
          {order.items.map((item) => (
            <li key={`${item.variantId}-${item.sku}`} className="flex justify-between gap-2 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">{item.articleName}</p>
                <OrderItemOptions item={item} className="text-[var(--color-text-soft)]" />
                <p className="text-[var(--color-text-muted)]">
                  {t('orders:qty')} {item.quantity}
                </p>
              </div>
              <p className="tabular-nums font-medium">{formatMKD(item.lineTotal, locale)}</p>
            </li>
          ))}
        </ul>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt>{t('orders:subtotal')}</dt>
            <dd className="tabular-nums">{formatMKD(order.subtotal, locale)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{t('orders:deliveryFee')}</dt>
            <dd className="tabular-nums">{formatMKD(order.deliveryFee, locale)}</dd>
          </div>
          <div className="flex justify-between font-semibold">
            <dt>{t('orders:total')}</dt>
            <dd className="tabular-nums">{formatMKD(order.total, locale)}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-2">
        <h2 className="font-medium">{t('orders:history')}</h2>
        <ol className="space-y-2 border-l border-[var(--color-border)] pl-4 text-sm">
          {order.history.map((h) => (
            <li key={h.id}>
              <p>
                {h.oldStatus != null ? `${t(`orders:statuses.${h.oldStatus}`)} → ` : null}
                <strong>{t(`orders:statuses.${h.newStatus}`)}</strong>
              </p>
              <p className="text-[var(--color-text-muted)]">
                {formatStoreDateTime(h.createdAt, locale)}
                {h.note ? ` — ${h.note}` : null}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {order.allowedNextStatuses.length > 0 ? (
        <section className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4">
          <h2 className="font-medium">{t('admin:changeStatus')}</h2>
          <div className="flex flex-wrap gap-2">
            {order.allowedNextStatuses.map((s) => (
              <Button key={s} type="button" variant={s === 4 ? 'ghost' : 'secondary'} onClick={() => setPendingStatus(s)}>
                {t(`orders:statuses.${s}`)}
              </Button>
            ))}
          </div>
        </section>
      ) : (
        <p className="text-sm text-[var(--color-text-muted)]">{t('admin:noStatusChanges')}</p>
      )}

      <Modal
        open={pendingStatus != null}
        title={t('admin:confirmStatusTitle', {
          status: pendingStatus != null ? t(`orders:statuses.${pendingStatus}`) : '',
        })}
        onClose={() => {
          if (!saving) {
            setPendingStatus(null)
            setError(null)
          }
        }}
      >
        <p className="mb-3 text-sm text-[var(--color-text-muted)]">{t('admin:confirmStatusBody')}</p>
        <label className="mb-4 block space-y-1 text-sm">
          <span>{t('admin:statusNote')}</span>
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </label>
        {error ? (
          <p className="mb-3 text-sm text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button type="button" disabled={saving} onClick={() => void confirmStatusChange()}>
            {saving ? t('common:loading') : t('admin:confirmStatus')}
          </Button>
          <Button type="button" variant="ghost" disabled={saving} onClick={() => setPendingStatus(null)}>
            {t('common:close')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
