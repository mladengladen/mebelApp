import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../../../components/ui/Icon'
import { Skeleton } from '../../../../components/ui/Skeleton'
import type { CategoryDto } from '../../types/catalog'

/** Typographic index of top-level categories beside an editorial photo. */
export function CategoryIndex({ categories, loading }: { categories: CategoryDto[]; loading: boolean }) {
  const { t } = useTranslation('home')

  return (
    <section aria-labelledby="home-categories-title" className="container-page pb-[var(--section-y)]">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[5fr_6fr] lg:gap-20">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-sm)] bg-[var(--color-surface)] lg:aspect-auto lg:min-h-[36rem]">
          <img
            src="/images/editorial-texture-1400.webp"
            alt=""
            width={1400}
            height={933}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-center">
          <p className="eyebrow text-[var(--color-text-muted)]">{t('collectionsEyebrow')}</p>
          <h2 id="home-categories-title" className="display-heading mt-4 text-[length:var(--text-4xl)]">
            {t('collectionsHeading')}
          </h2>

          <ol className="mt-10 border-t border-[var(--color-border)]">
            {loading && categories.length === 0
              ? [0, 1, 2].map((i) => (
                  <li key={i} className="border-b border-[var(--color-border)] py-6">
                    <Skeleton className="h-9 w-1/2" />
                  </li>
                ))
              : categories.map((c, i) => (
                  <li key={c.id} className="border-b border-[var(--color-border)]">
                    <Link
                      to={`/articles?category=${c.slug}`}
                      className="group flex min-h-20 items-center gap-6 py-4 lg:min-h-24"
                    >
                      <span className="eyebrow w-8 shrink-0 tabular-nums text-[var(--color-text-muted)]">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="display-heading flex-1 text-[2rem] transition-transform duration-[var(--duration-slow)] ease-[var(--ease-luxe)] group-hover:translate-x-2 lg:text-[2.75rem]">
                        {c.name}
                      </span>
                      <Icon
                        name="arrowRight"
                        size={22}
                        className="text-[var(--color-text-muted)] transition-[color,transform] duration-[var(--duration-slow)] ease-[var(--ease-luxe)] group-hover:translate-x-1 group-hover:text-[var(--color-text)]"
                      />
                    </Link>
                  </li>
                ))}
          </ol>

          <Link to="/articles" className="eyebrow link-underline mt-10 self-start">
            {t('viewAllCategories')}
          </Link>
        </div>
      </div>
    </section>
  )
}
