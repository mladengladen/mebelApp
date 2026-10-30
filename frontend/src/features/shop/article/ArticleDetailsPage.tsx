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
import { useStickyAtRest } from './hooks/useStickyAtRest'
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
  const stickyRef = useStickyAtRest<HTMLDivElement>()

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

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16 xl:gap-24">
        {/* Desktop: breadcrumbs + photo move as one column, locked in place until the details have scrolled past. */}
        <div ref={stickyRef} className="min-w-0 space-y-6 self-start lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:space-y-10">
          <Breadcrumbs
            items={[
              { label: t('common:home'), to: '/' },
              { label: article.categoryName, to: `/articles?category=${article.categorySlug}` },
              { label: title },
            ]}
          />
          <ArticleImage name={title} images={mainImages} gallery={galleryImages} variantKey={String(selected?.id ?? 'none')} />
        </div>
        {/* lg:pt-16 = one breadcrumb line (1.5rem) + its gap (2.5rem), so the title lines up with the photo. */}
        <div className="space-y-10 lg:pt-16">
          <ArticleBuyBox
            ref={buttonRowRef}
            article={article}
            selection={selection}
            price={price}
            added={added}
            canAdd={canAdd}
            onAdd={add}
          />
          <ArticleInfo article={article} sku={selected?.sku ?? null} dimensions={selected} />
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
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16 xl:gap-24" aria-busy="true">
      <Skeleton className="-mx-[var(--gutter)] aspect-[3/2] sm:mx-0" />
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
