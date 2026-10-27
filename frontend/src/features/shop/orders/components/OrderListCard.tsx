import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../../../components/ui/Icon'
import { formatMKD } from '../../../../lib/formatMKD'
import { formatStoreDateTime } from '../../../../lib/formatStoreDateTime'
import type { OrderListItem } from '../api/ordersQueryApi'
import { OrderStatusPill } from './OrderStatusPill'

/** One order in My Orders: number and date, status, item count, server total. */
export function OrderListCard({ order }: { order: OrderListItem }) {
  const { t, i18n } = useTranslation('orders')
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'

  return (
    <Link
      to={`/orders/${order.id}`}
      className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 border-b border-[var(--color-border)] py-6 transition-colors hover:bg-[var(--color-bg-elevated)] sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto_auto] sm:px-4"
    >
      <div className="min-w-0">
        <p className="font-display text-[1.375rem] font-medium leading-tight lining-nums tabular-nums">
          {t('orderNumber')} {order.orderNumber}
        </p>
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">{formatStoreDateTime(order.createdAt, locale)}</p>
      </div>
      <div className="col-span-2 row-start-2 flex flex-wrap items-center gap-3 sm:col-span-1 sm:row-start-auto">
        <OrderStatusPill status={order.status} />
        <span className="text-xs text-[var(--color-text-muted)]">{t('itemCount', { count: order.itemCount })}</span>
      </div>
      <p className="text-right text-sm font-medium tabular-nums">{formatMKD(order.total, locale)}</p>
      <Icon
        name="arrowRight"
        size={18}
        className="hidden text-[var(--color-text-muted)] transition-transform duration-[var(--duration-normal)] group-hover:translate-x-1 group-hover:text-[var(--color-text)] sm:block"
      />
      {order.canCancel && order.cancelDeadlineUtc ? (
        <p className="col-span-2 text-xs text-[var(--color-accent)] sm:col-span-4">
          {t('cancelDeadline', { time: formatStoreDateTime(order.cancelDeadlineUtc, locale) })}
        </p>
      ) : null}
    </Link>
  )
}
