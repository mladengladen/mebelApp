import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Price, type PriceDto } from '../../../components/price/Price'
import { Badge } from '../../../components/ui/Badge'

type StockState = { state: string; stockLeft: number | null }

type ArticleCardProps = {
  slug: string
  name: string
  images: { thumbnail: string | null; card: string | null; full: string | null }
  price: PriceDto
  showFrom: boolean
  stockState: StockState
  hasPromotion: boolean
  eager?: boolean
}

export function ArticleCard({ slug, name, images, price, showFrom, stockState, hasPromotion, eager }: ArticleCardProps) {
  const { t } = useTranslation('catalog')
  const src = images.card ?? images.thumbnail

  return (
    <Link
      to={`/articles/${slug}`}
      className="group block animate-fade-up overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] transition-shadow hover:shadow-[var(--shadow-sm)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[var(--color-surface)]">
        {src ? (
          <img
            src={src}
            alt={name}
            width={600}
            height={450}
            loading={eager ? 'eager' : 'lazy'}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[var(--color-text-muted)]">{t('noImage')}</div>
        )}
        {hasPromotion ? (
          <span className="absolute left-3 top-3">
            <Badge>{t('sale')}</Badge>
          </span>
        ) : null}
      </div>
      <div className="space-y-2 p-4">
        <h3 className="line-clamp-2 text-base font-medium text-[var(--color-text)]">{name}</h3>
        <Price price={price} showFrom={showFrom} />
        {stockState.state === 'LowStock' ? (
          <p className="text-sm text-[var(--color-accent)]">{t('onlyNLeft', { count: stockState.stockLeft })}</p>
        ) : stockState.state === 'OutOfStock' ? (
          <p className="text-sm text-[var(--color-text-muted)]">{t('outOfStock')}</p>
        ) : null}
      </div>
    </Link>
  )
}
