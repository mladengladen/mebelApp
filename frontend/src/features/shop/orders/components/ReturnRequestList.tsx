import { useTranslation } from 'react-i18next'
import { StatusPill } from '../../../../components/ui/StatusPill'
import { formatStoreDateTime } from '../../../../lib/formatStoreDateTime'
import type { CustomerReturnRequest } from '../api/returnsApi'
import { RETURN_STATUS_KEY, RETURN_STATUS_TONE } from '../constants/orderStatus'

/** The customer's return requests with status and the shop's note. */
export function ReturnRequestList({ returns }: { returns: CustomerReturnRequest[] }) {
  const { t, i18n } = useTranslation('orders')
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'

  if (returns.length === 0) {
    return <p className="text-sm text-[var(--color-text-muted)]">{t('returns.noRequests')}</p>
  }

  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {returns.map((r) => (
        <li key={r.id} className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-lg font-medium leading-snug">
                {r.articleName} <span className="font-sans text-sm text-[var(--color-text-muted)]">× {r.quantity}</span>
              </p>
              <p className="mt-1 text-xs text-[var(--color-text-muted)] tabular-nums">
                {t('orderNumber')} {r.orderNumber} · {formatStoreDateTime(r.createdAt, locale)}
              </p>
            </div>
            <StatusPill tone={RETURN_STATUS_TONE[r.status] ?? 'neutral'}>
              {t(`returns.statuses.${RETURN_STATUS_KEY[r.status] ?? 'Pending'}`)}
            </StatusPill>
          </div>
          {r.adminNote ? (
            <blockquote className="border-l-2 border-[var(--color-border-strong)] pl-3 text-sm text-[var(--color-text-soft)]">
              <span className="eyebrow mb-1 block text-[var(--color-text-muted)]">{t('returns.adminNote')}</span>
              {r.adminNote}
            </blockquote>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
