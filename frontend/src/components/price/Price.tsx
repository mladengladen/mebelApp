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
    <span className={className}>
      {showFrom ? <span className="mr-1 text-sm text-[var(--color-text-muted)]">{t('from')}</span> : null}
      <span className="font-semibold tabular-nums">{formatMKD(price.finalPrice, locale)}</span>
      {price.hasPromotion && price.originalPrice > price.finalPrice ? (
        <span className="ml-2 text-sm text-[var(--color-text-muted)] line-through tabular-nums">
          {formatMKD(price.originalPrice, locale)}
        </span>
      ) : null}
    </span>
  )
}
