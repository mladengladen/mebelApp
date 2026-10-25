import { useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../../../components/seo/Seo'
import { Breadcrumbs } from '../../../components/ui/Breadcrumbs'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Skeleton } from '../../../components/ui/Skeleton'
import { useInView } from '../../../hooks/useInView'
import type { ArticleDetailsDto } from '../types/catalog'
import { useArticleDetails } from './hooks/useArticleDetails'
import { useVariantSelection } from './hooks/useVariantSelection'
import { useAddToCart } from './hooks/useAddToCart'
import { ArticleImage } from './components/ArticleImage'
import { ArticleBuyBox } from './components/ArticleBuyBox'
import { ArticleInfo } from './components/ArticleInfo'
import { StickyAddToCartBar } from './components/StickyAddToCartBar'
import { RelatedArticles } from './components/RelatedArticles'

export function ArticleDetailsPage() {
  const { slug = '' } = useParams()
  const { t } = useTranslation('catalog')
  const { article, loading } = useArticleDetails(slug)

  if (loading && !article) return <ArticleDetailsSkeleton />
  if (!article) {
    return (
      <>
        <Seo title={`${t('notFound')} — Mebel`} />
        <EmptyState
          title={t('notFound')}
          action={
            <ButtonLink to="/articles" variant="secondary">
              {t('viewAll')}
            </ButtonLink>
          }
        />
      </>
    )
  }
  // Keyed by id: a new article starts a fresh variant selection; a language switch keeps it.
  return <ArticleDetails key={article.id} article={article} />
}

function ArticleDetails({ article }: { article: ArticleDetailsDto }) {
  const { t } = useTranslation(['catalog', 'common'])
  const selection = useVariantSelection(article)
  const { selected } = selection
  const { add, added, canAdd } = useAddToCart(article, selected)
  const buttonRowRef = useRef<HTMLDivElement>(null)
  const buttonInView = useInView(buttonRowRef)

  const price = selected?.price ?? article.price
  const stock = selected?.stockState ?? article.stockState
  const image = article.images.full ?? article.images.card

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: article.name,
    description: article.description ?? undefined,
    image: image ? [image] : undefined,
    sku: selected?.sku,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'MKD',
      price: price.finalPrice,
      availability: stock.state === 'OutOfStock' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
    },
  }

  return (
    <div className="space-y-[var(--section-y)] pb-24 lg:pb-0">
      <Seo title={`${article.name} — Mebel`} description={article.description ?? undefined} jsonLd={jsonLd} />

      <div className="space-y-6 lg:space-y-10">
        <Breadcrumbs
          items={[
            { label: t('common:home'), to: '/' },
            { label: article.categoryName, to: `/articles?category=${article.categorySlug}` },
            { label: article.name },
          ]}
        />
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16 xl:gap-24">
          <ArticleImage name={article.name} images={article.images} />
          <div className="space-y-10">
            <ArticleBuyBox
              ref={buttonRowRef}
              article={article}
              selection={selection}
              price={price}
              stock={stock}
              added={added}
              canAdd={canAdd}
              onAdd={add}
            />
            <ArticleInfo article={article} sku={selected?.sku ?? null} />
          </div>
        </div>
      </div>

      <RelatedArticles articleId={article.id} categorySlug={article.categorySlug} categoryName={article.categoryName} />

      <StickyAddToCartBar
        visible={!buttonInView}
        name={article.name}
        price={price}
        canAdd={canAdd}
        added={added}
        outOfStock={stock.state === 'OutOfStock'}
        onAdd={add}
      />
    </div>
  )
}

function ArticleDetailsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16 xl:gap-24" aria-busy="true">
      <Skeleton className="-mx-[var(--gutter)] aspect-[4/5] sm:mx-0" />
      <div className="space-y-5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-12 w-4/5" />
        <Skeleton className="h-6 w-32" />
        <Skeleton className="mt-8 h-24 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    </div>
  )
}
