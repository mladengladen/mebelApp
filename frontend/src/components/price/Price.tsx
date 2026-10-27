import { clsx } from 'clsx'
import { useTranslation } from 'react-i18next'
import { formatMKD } from '../../lib/formatMKD'

export type PriceDto = {
  originalPrice: number
  finalPrice: number
  discountAmount: number
  discountPercent: number | null
  hasPromotion: boolean
  promotionId: number | null
}

export function Price({
  price,
  showFrom,
  className,
}: {
  price: PriceDto
  showFrom?: boolean
  className?: string
}) {
  const { i18n, t } = useTranslation('catalog')
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'

  return (
    <span className={clsx('inline-flex flex-wrap items-baseline gap-x-2', className)}>
      {showFrom ? <span className="text-[0.85em] text-[var(--color-text-muted)]">{t('from')}</span> : null}
      <span className="font-medium tabular-nums text-[var(--color-text)]">{formatMKD(price.finalPrice, locale)}</span>
      {price.hasPromotion && price.originalPrice > price.finalPrice ? (
        <s className="text-[0.85em] text-[var(--color-text-muted)] tabular-nums">{formatMKD(price.originalPrice, locale)}</s>
      ) : null}
    </span>
  )
}
