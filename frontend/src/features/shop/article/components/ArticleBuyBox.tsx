import { forwardRef } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Price, type PriceDto } from '../../../../components/price/Price'
import { Badge } from '../../../../components/ui/Badge'
import { OPEN_CART_EVENT } from '../../../../constants/events'
import { TrustList } from '../../components/TrustList'
import type { ArticleDetailsDto } from '../../types/catalog'
import type { useVariantSelection } from '../hooks/useVariantSelection'
import { ColorSwatchPicker } from './ColorSwatchPicker'
import { FabricPicker } from './FabricPicker'
import { AddToCartButton } from './AddToCartButton'

type Selection = ReturnType<typeof useVariantSelection>

function displayTitle(articleName: string, variantName?: string | null) {
  const v = variantName?.trim()
  return v ? `${articleName} — ${v}` : articleName
}

/** Name, server price, colour then fabric pickers, and the add action. */
export const ArticleBuyBox = forwardRef<
  HTMLDivElement,
  {
    article: ArticleDetailsDto
    selection: Selection
    price: PriceDto
    added: boolean
    canAdd: boolean
    onAdd: () => void
  }
>(function ArticleBuyBox({ article, selection, price, added, canAdd, onAdd }, buttonRowRef) {
  const { t } = useTranslation('catalog')
  const { chosen, choose, selected, colors, fabrics, fabricContext, showFabrics, needsCombination } = selection
  const title = displayTitle(article.name, selected?.name)

  return (
    <div className="space-y-8">
      <div className="space-y-5">
        <Link to={`/articles?category=${article.categorySlug}`} className="eyebrow text-[var(--color-text-muted)] hover:text-[var(--color-text)]">
          {article.categoryName}
        </Link>
        <h1 className="display-heading text-[length:var(--text-4xl)]">{title}</h1>
        <div className="flex flex-wrap items-center gap-3">
          <Price price={price} showFrom={!selected && article.showFrom} className="text-xl" />
          {price.hasPromotion ? (
            <Badge tone="accent">{price.discountPercent ? `−${price.discountPercent}%` : t('sale')}</Badge>
          ) : null}
        </div>
      </div>

      {article.description ? <p className="max-w-prose leading-relaxed text-[var(--color-text-soft)]">{article.description}</p> : null}

      <div className="space-y-6 border-t border-[var(--color-border)] pt-8">
        <ColorSwatchPicker options={colors} chosenId={chosen.color} onChoose={choose.color} />
        {showFabrics ? (
          <FabricPicker
            options={fabrics}
            chosenId={chosen.fabric}
            fabricContext={fabricContext}
            onChoose={choose.fabric}
          />
        ) : null}
        {!selected ? <p className="text-sm text-[var(--color-text-muted)]">{t('chooseOptions')}</p> : null}
      </div>

      <div ref={buttonRowRef} className="space-y-3">
        <AddToCartButton className="w-full" canAdd={canAdd} added={added} needsCombination={needsCombination} onAdd={onAdd} />
        <p role="status" className="min-h-6 text-center text-sm text-[var(--color-text-soft)]">
          {needsCombination ? (
            t('chooseOptions')
          ) : added ? (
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

export { displayTitle }
