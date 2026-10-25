import { useTranslation } from 'react-i18next'
import { formatStoreDateTime } from '../../../../lib/formatStoreDateTime'
import type { OrderHistoryEntry } from '../api/ordersQueryApi'

/** Status history from the server, newest last, as a vertical timeline. */
export function OrderTimeline({ history }: { history: OrderHistoryEntry[] }) {
  const { t, i18n } = useTranslation('orders')
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'

  return (
    <ol className="relative space-y-6 border-l border-[var(--color-border-strong)] pl-6">
      {history.map((h) => (
        <li key={h.id} className="relative">
          <span aria-hidden="true" className="absolute -left-[1.84rem] top-1.5 size-2.5 rounded-full border border-[var(--color-text)] bg-[var(--color-bg)]" />
          <p className="text-sm text-[var(--color-text)]">
            {h.oldStatus != null ? (
              <span className="text-[var(--color-text-muted)]">{t(`statuses.${h.oldStatus}`)} → </span>
            ) : null}
            <strong className="font-semibold">{t(`statuses.${h.newStatus}`)}</strong>
          </p>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">{formatStoreDateTime(h.createdAt, locale)}</p>
          {h.note ? <p className="mt-2 text-sm text-[var(--color-text-soft)]">{h.note}</p> : null}
        </li>
      ))}
    </ol>
  )
}
