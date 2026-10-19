import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Modal } from '../../../../components/ui/Modal'
import { formatMKD } from '../../../../lib/formatMKD'
import type { OrderDetail } from '../api/ordersQueryApi'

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

export function OrderDetailView({
  order,
  onCancel,
  cancelPending,
}: {
  order: OrderDetail
  onCancel: () => Promise<void>
  cancelPending?: boolean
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

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-sm text-[var(--color-text-muted)]">
          {t('orders:placedAt')}: {formatWhen(order.createdAt, locale)}
        </p>
        <h1 className="text-2xl font-semibold tabular-nums">
          {t('orders:orderNumber')} {order.orderNumber}
        </h1>
        <p className="text-sm">
          {t('orders:status')}: <strong>{t(`orders:statuses.${order.status}`)}</strong>
          {' · '}
          {t('orders:payment')}: {t(`orders:paymentStatuses.${order.paymentStatus}`)} ({t(`orders:paymentMethods.${order.paymentMethod}`)})
          {' · '}
          {t('orders:delivery')}: {t(`orders:deliveryMethods.${order.deliveryMethod}`)}
        </p>
        {order.canCancel && order.cancelDeadlineUtc ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            {t('orders:cancelDeadline', { time: formatWhen(order.cancelDeadlineUtc, locale) })}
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
            <li key={`${item.variantId}-${item.sku}`} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">{item.articleName}</p>
                <p className="text-[var(--color-text-muted)]">
                  {t('orders:qty')} {item.quantity} · {formatMKD(item.finalUnitPrice, locale)}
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
                {formatWhen(h.createdAt, locale)}
                {h.note ? ` — ${h.note}` : null}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {order.canCancel ? (
        <Button type="button" variant="ghost" className="text-[var(--color-danger)]" onClick={() => setConfirmOpen(true)}>
          {t('orders:cancel')}
        </Button>
      ) : null}

      <Modal open={confirmOpen} title={t('orders:cancelConfirmTitle')} onClose={() => setConfirmOpen(false)}>
        <p className="mb-4 text-sm text-[var(--color-text-muted)]">{t('orders:cancelConfirmBody')}</p>
        {error ? (
          <p className="mb-3 text-sm text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button type="button" disabled={cancelPending} onClick={() => void confirmCancel()}>
            {t('orders:cancelConfirm')}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setConfirmOpen(false)}>
            {t('orders:cancelKeep')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
