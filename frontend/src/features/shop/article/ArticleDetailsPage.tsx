import { useMemo, useRef } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../../../components/seo/Seo'
import { Breadcrumbs } from '../../../components/ui/Breadcrumbs'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Skeleton } from '../../../components/ui/Skeleton'
import { useInView } from '../../../hooks/useInView'
import type { ArticleImages } from '../../../lib/articleSrcSet'
import type { ArticleDetailsDto } from '../types/catalog'
import { useArticleDetails } from './hooks/useArticleDetails'
import { useVariantSelection } from './hooks/useVariantSelection'
import { useAddToCart } from './hooks/useAddToCart'
import { useSharedDimensions } from './hooks/useSharedDimensions'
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
  const [searchParams] = useSearchParams()
  const colorParam = Number(searchParams.get('color'))
  const selection = useVariantSelection(article, Number.isFinite(colorParam) && colorParam > 0 ? colorParam : null)
  const { selected } = selection
  const { add, added, canAdd } = useAddToCart(article, selected)
  const buttonRowRef = useRef<HTMLDivElement>(null)
  const buttonInView = useInView(buttonRowRef)
  const dimensions = useSharedDimensions(article, selected, selection.chosen)

  const price = selected?.price ?? article.price
  const title =
    selected?.name?.trim() ? `${article.name} — ${selected.name.trim()}` : article.name

  const galleryImages = useMemo(() => {
    const fullGallery = article.gallery?.length
      ? article.gallery
      : [{ id: 0, sortOrder: 0, images: article.images }]
    const colorId = selection.chosen.color
    const fabricId = selection.chosen.fabric
    if (colorId == null && fabricId == null) {
      return fullGallery.map((g) => g.images)
    }

    const matchingIds = new Set<number>()
    for (const v of article.variants) {
      if (!v.isActive) continue
      if (colorId != null && v.colorId !== colorId) continue
      if (fabricId != null && v.fabricId !== fabricId) continue
      for (const id of v.imageIds?.length ? v.imageIds : v.imageId != null ? [v.imageId] : []) {
        matchingIds.add(id)
      }
    }

    const filtered = fullGallery.filter((g) => matchingIds.has(g.id)).map((g) => g.images)
    return filtered.length ? filtered : fullGallery.map((g) => g.images)
  }, [article.gallery, article.images, article.variants, selection.chosen.color, selection.chosen.fabric])

  // The main photo follows the selected variant; otherwise the first filtered/fallback gallery image.
  const mainImages: ArticleImages = selected?.image ?? galleryImages[0] ?? article.images
  const image = mainImages.full ?? mainImages.card

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: title,
    description: article.description ?? undefined,
    image: image ? [image] : undefined,
    sku: selected?.sku,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'MKD',
      price: price.finalPrice,
      availability: 'https://schema.org/InStock',
    },
  }

  return (
    <div className="space-y-[var(--section-y)] pb-24 lg:pb-0">
      <Seo title={`${title} — Mebel`} description={article.description ?? undefined} jsonLd={jsonLd} />

      {/*
        Phones: photo, buy box, then the details, in reading order.
        Desktop: the photo with the details under it on the left, and the buy box on the right.
        Both scroll with the page.
      */}
      <div className="space-y-6 lg:space-y-10">
        <Breadcrumbs
          items={[
            { label: t('common:home'), to: '/' },
            { label: article.categoryName, to: `/articles?category=${article.categorySlug}` },
            { label: title },
          ]}
        />
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr] lg:gap-x-12 xl:grid-cols-[minmax(0,1fr)_28rem] xl:gap-x-16">
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <ArticleImage name={title} images={mainImages} gallery={galleryImages} variantKey={String(selected?.id ?? 'none')} />
          </div>
          <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <ArticleBuyBox
              ref={buttonRowRef}
              article={article}
              selection={selection}
              price={price}
              added={added}
              canAdd={canAdd}
              onAdd={add}
            />
          </div>
          <div className="min-w-0 lg:col-start-1 lg:row-start-2">
            <ArticleInfo article={article} sku={selected?.sku ?? null} dimensions={dimensions} />
          </div>
        </div>
      </div>

      <RelatedArticles articleId={article.id} categorySlug={article.categorySlug} categoryName={article.categoryName} />

      <StickyAddToCartBar
        visible={!buttonInView}
        name={title}
        price={price}
        canAdd={canAdd}
        added={added}
        needsCombination={selection.needsCombination}
        onAdd={add}
      />
    </div>
  )
}

function ArticleDetailsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_28rem] xl:gap-16" aria-busy="true">
      <Skeleton className="aspect-[3/2] rounded-[var(--radius-md)]" />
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
