import { useTranslation } from 'react-i18next'
import { articleSrcSet, type ArticleImages } from '../../../../lib/articleSrcSet'
import { ARTICLE_IMAGE_WIDTHS } from '../../../../constants/images'

/** The article photo: edge to edge 4:5 on phones; on desktop it fills the screen height and stays pinned. */
export function ArticleImage({ name, images }: { name: string; images: ArticleImages }) {
  const { t } = useTranslation('catalog')
  const src = images.full ?? images.card ?? images.thumbnail

  return (
    <div className="-mx-[var(--gutter)] self-start overflow-hidden bg-[var(--color-surface)] sm:mx-0 sm:rounded-[var(--radius-sm)] lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
      {src ? (
        <img
          src={src}
          srcSet={articleSrcSet(images)}
          sizes="(min-width: 1024px) 58vw, 100vw"
          alt={name}
          width={ARTICLE_IMAGE_WIDTHS.full}
          height={ARTICLE_IMAGE_WIDTHS.full * 1.25}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="aspect-[4/5] w-full object-cover lg:aspect-auto lg:h-[min(calc(100svh-var(--header-h)-4rem),56rem)]"
        />
      ) : (
        <div className="flex aspect-[4/5] items-center justify-center font-display text-xl italic text-[var(--color-text-muted)] lg:aspect-auto lg:h-[min(calc(100svh-var(--header-h)-4rem),56rem)]">
          {t('noImage')}
        </div>
      )}
    </div>
  )
}
