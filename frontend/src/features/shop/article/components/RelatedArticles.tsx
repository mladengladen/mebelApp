import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { SectionHeading } from '../../../../components/ui/SectionHeading'
import { ArticleGrid } from '../../components/ArticleGrid'
import { useRelatedArticles } from '../hooks/useRelatedArticles'

/** "More from <category>": other pieces from the same category. Hidden when there are none. */
export function RelatedArticles({ articleId, categorySlug, categoryName }: { articleId: number; categorySlug: string; categoryName: string }) {
  const { t } = useTranslation('catalog')
  const { items, loading } = useRelatedArticles(categorySlug, articleId)

  if (!loading && items.length === 0) return null

  return (
    <section aria-labelledby="related-title" className="border-t border-[var(--color-border)] pt-[var(--section-y)]">
      <SectionHeading
        id="related-title"
        eyebrow={t('relatedEyebrow')}
        title={t('relatedHeading', { category: categoryName })}
        action={
          <Link to={`/articles?category=${categorySlug}`} className="eyebrow link-underline">
            {t('viewAll')}
          </Link>
        }
      />
      <div className="mt-12">
        <ArticleGrid articles={items} loading={loading} skeletonCount={4} eagerCount={0} />
      </div>
    </section>
  )
}
