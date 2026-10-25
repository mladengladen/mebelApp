import { forwardRef } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Price, type PriceDto } from '../../../../components/price/Price'
import { Badge } from '../../../../components/ui/Badge'
import { OPEN_CART_EVENT } from '../../../../constants/events'
import { StockLabel } from '../../components/StockLabel'
import { TrustList } from '../../components/TrustList'
import type { ArticleDetailsDto, StockStateDto } from '../../types/catalog'
import type { useVariantSelection } from '../hooks/useVariantSelection'
import { VariantPicker } from './VariantPicker'
import { AddToCartButton } from './AddToCartButton'

type Selection = ReturnType<typeof useVariantSelection>

/** Name, server price, stock, variant pickers, and the add action. The ref marks the button row. */
export const ArticleBuyBox = forwardRef<
  HTMLDivElement,
  {
    article: ArticleDetailsDto
    selection: Selection
    price: PriceDto
    stock: StockStateDto
    added: boolean
    canAdd: boolean
    onAdd: () => void
  }
>(function ArticleBuyBox({ article, selection, price, stock, added, canAdd, onAdd }, buttonRowRef) {
  const { t } = useTranslation('catalog')
  const { chosen, choose, optionAvailable, selected } = selection
  const outOfStock = stock.state === 'OutOfStock'

  return (
    <div className="space-y-8">
      <div className="space-y-5">
        <Link to={`/articles?category=${article.categorySlug}`} className="eyebrow text-[var(--color-text-muted)] hover:text-[var(--color-text)]">
          {article.categoryName}
        </Link>
        <h1 className="display-heading text-[length:var(--text-4xl)]">{article.name}</h1>
        <div className="flex flex-wrap items-center gap-3">
          <Price price={price} showFrom={!selected && article.showFrom} className="text-xl" />
          {price.hasPromotion ? (
            <Badge tone="accent">{price.discountPercent ? `−${price.discountPercent}%` : t('sale')}</Badge>
          ) : null}
        </div>
        <StockLabel stock={stock} />
      </div>

      {article.description ? <p className="max-w-prose leading-relaxed text-[var(--color-text-soft)]">{article.description}</p> : null}

      <div className="space-y-6 border-t border-[var(--color-border)] pt-8">
        <VariantPicker
          label={t('color')}
          options={article.availableColors}
          chosenId={chosen.color}
          isAvailable={(id) => optionAvailable('color', id)}
          onChoose={choose.color}
        />
        <VariantPicker
          label={t('size')}
          options={article.availableSizes}
          chosenId={chosen.size}
          isAvailable={(id) => optionAvailable('size', id)}
          onChoose={choose.size}
        />
        <VariantPicker
          label={t('angle')}
          options={article.availableAngles}
          chosenId={chosen.angle}
          isAvailable={(id) => optionAvailable('angle', id)}
          onChoose={choose.angle}
        />
        {!selected ? <p className="text-sm text-[var(--color-text-muted)]">{t('chooseOptions')}</p> : null}
      </div>

      <div ref={buttonRowRef} className="space-y-3">
        <AddToCartButton className="w-full" canAdd={canAdd} added={added} outOfStock={outOfStock} onAdd={onAdd} />
        <p role="status" className="min-h-6 text-center text-sm text-[var(--color-text-soft)]">
          {added ? (
            <>
              {t('addedToCartMessage')}{' '}
              <button
                type="button"
                className="underline underline-offset-4 hover:text-[var(--color-text)]"
                onClick={() => window.dispatchEvent(new Event(OPEN_CART_EVENT))}
              >
                {t('viewCart')}
              </button>
            </>
          ) : null}
        </p>
      </div>

      <div className="rounded-[var(--radius-sm)] bg-[var(--color-surface)] p-6">
        <TrustList />
      </div>
    </div>
  )
})
