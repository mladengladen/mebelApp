import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert } from '../../../../components/ui/Alert'
import { Button } from '../../../../components/ui/Button'
import { Modal } from '../../../../components/ui/Modal'
import { formatMKD } from '../../../../lib/formatMKD'
import { formatStoreDateTime } from '../../../../lib/formatStoreDateTime'
import type { OrderDetail } from '../api/ordersQueryApi'
import { DELIVERY_METHOD } from '../constants/orderStatus'
import { OrderStatusPill } from './OrderStatusPill'
import { OrderProgress } from './OrderProgress'
import { OrderTimeline } from './OrderTimeline'
import { OrderInfoCard } from './OrderInfoCard'
import { OrderItemOptions } from './OrderItemOptions'

/** Order page body shared by My Orders (account or guest session) and the tracking link. */
export function OrderDetailView({
  order,
  onCancel,
  cancelPending,
  eyebrow,
}: {
  order: OrderDetail
  onCancel: () => Promise<void>
  cancelPending?: boolean
  /** Small label above the order number, e.g. "Order tracking". */
  eyebrow?: string
}) {
  const { t, i18n } = useTranslation(['orders', 'common'])
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirmCancel() {
    setError(null)
    try {
      await onCancel()
      setConfirmOpen(false)
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(
        t(`orders:errors.${code ?? 'generic'}`, {
          defaultValue: t('orders:errors.generic'),
        }),
      )
    }
  }

  const address = [
    [order.shipFirstName, order.shipLastName].filter(Boolean).join(' '),
    order.shipSettlement,
    [order.shipStreet, order.shipStreetNumber].filter(Boolean).join(' '),
    order.shipBuildingNumber,
    order.shipBlockEntrance,
    order.shipApartment,
  ].filter(Boolean)

  const money = (amount: number) => formatMKD(amount, locale)

  return (
    <div className="space-y-12">
      <header className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-3">
            <p className="eyebrow text-[var(--color-text-muted)]">
              {eyebrow ? `${eyebrow} · ` : ''}
              {t('orders:placedAt')} {formatStoreDateTime(order.createdAt, locale)}
            </p>
            <h1 className="display-heading text-[length:var(--text-4xl)] lining-nums tabular-nums">
              {t('orders:orderNumber')} {order.orderNumber}
            </h1>
          </div>
          <OrderStatusPill status={order.status} />
        </div>
        <OrderProgress status={order.status} />
      </header>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] xl:gap-20">
        <div className="space-y-12">
          <section aria-labelledby="order-items-title">
            <h2 id="order-items-title" className="mb-4 text-[1.75rem] leading-tight">
              {t('orders:items')}
            </h2>
            <ul className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
              {order.items.map((item) => (
                <li key={`${item.variantId}-${item.sku}`} className="flex items-start justify-between gap-6 py-5">
                  <div className="min-w-0">
                    <p className="font-display text-lg font-medium leading-snug">{item.articleName}</p>
                    <OrderItemOptions item={item} className="mt-1 text-sm text-[var(--color-text-soft)]" />
                    <p className="mt-1 text-xs text-[var(--color-text-muted)] tabular-nums">
                      {item.quantity} × {money(item.finalUnitPrice)}
                      {item.sku ? <span className="ml-2 font-mono">{item.sku}</span> : null}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-medium tabular-nums">{money(item.lineTotal)}</p>
                </li>
              ))}
            </ul>
            <dl className="ml-auto mt-6 max-w-sm space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--color-text-soft)]">{t('orders:subtotal')}</dt>
                <dd className="tabular-nums">{money(order.subtotal)}</dd>
              </div>
              {order.discountTotal > 0 ? (
                <div className="flex justify-between text-[var(--color-accent)]">
                  <dt>{t('orders:discount')}</dt>
                  <dd className="tabular-nums">−{money(order.discountTotal)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-[var(--color-text-soft)]">{t('orders:deliveryFee')}</dt>
                <dd className="tabular-nums">{order.deliveryFee === 0 ? t('orders:free') : money(order.deliveryFee)}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-[var(--color-border)] pt-4">
                <dt className="eyebrow">{t('orders:total')}</dt>
                <dd className="font-display text-[1.75rem] font-medium lining-nums tabular-nums">{money(order.total)}</dd>
              </div>
              {order.vatRatePercent > 0 ? (
                <p className="text-right text-xs text-[var(--color-text-muted)]">
                  {t('orders:vatIncluded', { amount: money(order.vatAmount), rate: order.vatRatePercent })}
                </p>
              ) : null}
            </dl>
          </section>

          {order.history.length > 0 ? (
            <section aria-labelledby="order-history-title">
              <h2 id="order-history-title" className="mb-6 text-[1.75rem] leading-tight">
                {t('orders:history')}
              </h2>
              <OrderTimeline history={order.history} />
            </section>
          ) : null}
        </div>

        <aside className="space-y-4" aria-label={t('orders:detailsAside')}>
          <OrderInfoCard title={t('orders:delivery')}>
            <p className="font-medium text-[var(--color-text)]">{t(`orders:deliveryMethods.${order.deliveryMethod}`)}</p>
            {order.deliveryMethod === DELIVERY_METHOD.Delivery && address.length > 0
              ? address.map((line) => <p key={line}>{line}</p>)
              : null}
          </OrderInfoCard>
          {order.contactEmail || order.contactPhone ? (
            <OrderInfoCard title={t('orders:contact')}>
              {order.contactEmail ? <p className="break-all">{order.contactEmail}</p> : null}
              {order.contactPhone ? <p className="tabular-nums">{order.contactPhone}</p> : null}
            </OrderInfoCard>
          ) : null}
          <OrderInfoCard title={t('orders:payment')}>
            <p className="font-medium text-[var(--color-text)]">{t(`orders:paymentMethods.${order.paymentMethod}`)}</p>
            <p>{t(`orders:paymentStatuses.${order.paymentStatus}`)}</p>
          </OrderInfoCard>
          {order.canCancel ? (
            <div className="space-y-3 pt-4">
              <Button type="button" variant="danger" className="w-full" onClick={() => setConfirmOpen(true)}>
                {t('orders:cancel')}
              </Button>
              {order.cancelDeadlineUtc ? (
                <p className="text-center text-xs text-[var(--color-text-muted)]">
                  {t('orders:cancelDeadline', { time: formatStoreDateTime(order.cancelDeadlineUtc, locale) })}
                </p>
              ) : null}
            </div>
          ) : null}
        </aside>
      </div>

      <Modal open={confirmOpen} title={t('orders:cancelConfirmTitle')} onClose={() => setConfirmOpen(false)}>
        <p className="mb-6 text-sm leading-relaxed text-[var(--color-text-soft)]">{t('orders:cancelConfirmBody')}</p>
        {error ? <Alert tone="danger" className="mb-4">{error}</Alert> : null}
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button type="button" disabled={cancelPending} onClick={() => void confirmCancel()}>
            {t('orders:cancelConfirm')}
          </Button>
          <Button type="button" variant="secondary" onClick={() => setConfirmOpen(false)}>
            {t('orders:cancelKeep')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
