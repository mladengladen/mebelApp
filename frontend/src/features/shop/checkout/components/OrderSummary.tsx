import { useTranslation } from 'react-i18next'
import { Skeleton } from '../../../../components/ui/Skeleton'
import { formatMKD } from '../../../../lib/formatMKD'
import type { CartPriceResponse } from '../../cart/api/cartApi'

/** Server-priced lines and totals. Every number here comes from the pricing endpoint. */
export function OrderSummary({ summary }: { summary: CartPriceResponse | null }) {
  const { t, i18n } = useTranslation(['checkout', 'common'])
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const money = (amount: number) => formatMKD(amount, locale)

  if (!summary) {
    return (
      <div className="space-y-4" aria-busy="true">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="aspect-[3/2] w-20" />
            <div className="flex-1 space-y-2 pt-1">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        ))}
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ul className="space-y-4">
        {summary.lines.map((line) => {
          const options = [line.fabricMaterialName, line.fabricName, line.colorName, line.dimensions]
            .filter(Boolean)
            .join(' · ')
          return (
          <li key={line.variantId} className="flex gap-4">
            <div className="relative aspect-[3/2] w-20 shrink-0 overflow-hidden rounded-[var(--radius-sm)] bg-[var(--color-surface)]">
              {line.imageUrl ? <img src={line.imageUrl} alt="" width={80} height={53} className="h-full w-full object-cover" /> : null}
              <span className="absolute right-0 top-0 inline-flex min-w-5 items-center justify-center rounded-bl-[var(--radius-sm)] bg-[var(--color-primary)] px-1 text-[0.625rem] font-semibold leading-5 text-[var(--color-primary-contrast)] tabular-nums">
                {line.quantity}
              </span>
            </div>
            <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-lg font-medium leading-snug">{line.articleName}</p>
                {options ? <p className="text-xs text-[var(--color-text-muted)]">{options}</p> : null}
                <p className="text-xs text-[var(--color-text-muted)]">{t('checkout:quantity', { count: line.quantity })}</p>
              </div>
              <p className="shrink-0 text-sm tabular-nums">{money(line.lineTotal)}</p>
            </div>
          </li>
          )
        })}
      </ul>

      <dl className="space-y-2 border-t border-[var(--color-border)] pt-5 text-sm">
        <div className="flex justify-between">
          <dt className="text-[var(--color-text-soft)]">{t('checkout:subtotal')}</dt>
          <dd className="tabular-nums">{money(summary.subtotal)}</dd>
        </div>
        {summary.discountTotal > 0 ? (
          <div className="flex justify-between text-[var(--color-accent)]">
            <dt>{t('checkout:discount')}</dt>
            <dd className="tabular-nums">−{money(summary.discountTotal)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt className="text-[var(--color-text-soft)]">{t('checkout:deliveryFee')}</dt>
          <dd className="tabular-nums">{summary.deliveryFee === 0 ? t('checkout:free') : money(summary.deliveryFee)}</dd>
        </div>
        <div className="flex items-baseline justify-between border-t border-[var(--color-border)] pt-4">
          <dt className="eyebrow">{t('common:total')}</dt>
          <dd className="font-display text-[1.75rem] font-medium lining-nums tabular-nums">{money(summary.total)}</dd>
        </div>
        {summary.vatRatePercent > 0 ? (
          <p className="text-right text-xs text-[var(--color-text-muted)]">
            {t('checkout:vatIncluded', { amount: money(summary.vatAmount), rate: summary.vatRatePercent })}
          </p>
        ) : null}
      </dl>

      {!summary.meetsMinimumOrder && summary.minimumOrderAmount > 0 ? (
        <p className="text-sm text-[var(--color-danger)]">{t('checkout:minimumOrderNotice', { amount: money(summary.minimumOrderAmount) })}</p>
      ) : null}
    </div>
  )
}
