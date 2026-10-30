import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { SectionHeading } from '../../../../components/ui/SectionHeading'
import { EmptyState } from '../../../../components/ui/EmptyState'
import { ArticleRail } from '../../components/ArticleRail'
import type { ArticleCardDto } from '../../types/catalog'

export function NewArrivals({ articles, loading }: { articles: ArticleCardDto[]; loading: boolean }) {
  const { t } = useTranslation(['home', 'catalog'])

  return (
    <section aria-labelledby="home-arrivals-title" className="container-page pb-[var(--section-y)]">
      <SectionHeading
        id="home-arrivals-title"
        title={t('home:arrivalsHeading')}
        action={
          <Link to="/articles" className="eyebrow link-underline">
            {t('catalog:viewAll')}
          </Link>
        }
      />
      <div className="mt-12 lg:mt-16">
        {!loading && articles.length === 0 ? (
          <EmptyState title={t('catalog:noResults')} />
        ) : (
          <ArticleRail articles={articles} loading={loading} label={t('home:arrivalsHeading')} />
        )}
      </div>
    </section>
  )
}
