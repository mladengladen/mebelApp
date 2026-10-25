import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Price, type PriceDto } from '../../../components/price/Price'
import { Badge } from '../../../components/ui/Badge'
import { ARTICLE_CARD_SIZES, ARTICLE_IMAGE_WIDTHS } from '../../../constants/images'
import { articleSrcSet, type ArticleImages } from '../../../lib/articleSrcSet'

type StockState = { state: string; stockLeft: number | null }

type ArticleCardProps = {
  slug: string
  name: string
  images: ArticleImages
  price: PriceDto
  showFrom: boolean
  stockState: StockState
  hasPromotion: boolean
  eager?: boolean
}

export function ArticleCard({ slug, name, images, price, showFrom, stockState, hasPromotion, eager }: ArticleCardProps) {
  const { t } = useTranslation('catalog')
  const src = images.card ?? images.full ?? images.thumbnail
  const outOfStock = stockState.state === 'OutOfStock'

  return (
    <Link to={`/articles/${slug}`} className="group block animate-fade-up focus-visible:outline-offset-4">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-sm)] bg-[var(--color-surface)]">
        {src ? (
          <img
            src={src}
            srcSet={articleSrcSet(images)}
            sizes={ARTICLE_CARD_SIZES}
            alt={name}
            width={ARTICLE_IMAGE_WIDTHS.card}
            height={Math.round(ARTICLE_IMAGE_WIDTHS.card * 1.25)}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-[var(--duration-reveal)] ease-[var(--ease-luxe)] group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center font-display text-lg italic text-[var(--color-text-muted)]">
            {t('noImage')}
          </div>
        )}
        {hasPromotion ? (
          <span className="absolute left-3 top-3">
            <Badge tone="paper">{price.discountPercent ? `−${price.discountPercent}%` : t('sale')}</Badge>
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-1 pt-4">
        <h3 className="font-display text-[1.25rem] font-medium leading-snug text-[var(--color-text)] [font-synthesis:none] sm:text-[1.375rem]">
          <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-[var(--duration-slow)] ease-[var(--ease-luxe)] group-hover:bg-[length:100%_1px]">
            {name}
          </span>
        </h3>
        <Price price={price} showFrom={showFrom} className="text-sm" />
        {stockState.state === 'LowStock' ? (
          <p className="text-xs font-medium text-[var(--color-accent)]">{t('onlyNLeft', { count: stockState.stockLeft ?? 0 })}</p>
        ) : outOfStock ? (
          <p className="text-xs text-[var(--color-text-muted)]">{t('outOfStock')}</p>
        ) : null}
      </div>
    </Link>
  )
}
