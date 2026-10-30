import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Icon } from '../../../components/ui/Icon'
import { ArticleCard } from './ArticleCard'
import { ArticleCardSkeleton } from './ArticleCardSkeleton'
import type { ArticleCardDto } from '../types/catalog'

// Bare ‹ › beside the row (in its side margins, never over a photo), level with the photos.
// Phones have no room for the margins, so the row is swiped there and the arrows are hidden.
const sideArrow =
  'absolute z-[2] hidden size-12 -translate-y-1/2 sm:inline-flex items-center justify-center text-[color-mix(in_srgb,var(--color-text)_55%,transparent)] transition-[transform,color,opacity] duration-[var(--duration-normal)] ease-[var(--ease-out)] hover:text-[color-mix(in_srgb,var(--color-text)_85%,transparent)] active:scale-90'

/** Cards per view: 2 on phones, 3 on tablets, 4 on desktop (the gap is in the width math). */
const item = 'w-[calc((100%-1rem)/2)] shrink-0 snap-start md:w-[calc((100%-3rem)/3)] xl:w-[calc((100%-4.5rem)/4)]'

/**
 * One row of article cards that scrolls sideways (snap, swipe, trackpad) with ‹ › on the sides.
 * Each arrow moves by a full view and hides at its end of the row.
 */
export function ArticleRail({
  articles,
  loading,
  label,
}: {
  articles: ArticleCardDto[]
  loading: boolean
  /** Accessible name of the row, e.g. "Recently added". */
  label: string
}) {
  const { t } = useTranslation('catalog')
  const rowRef = useRef<HTMLUListElement>(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)
  /** Vertical centre of the card photos (3:2), so the arrows sit on them, not on the names. */
  const [photoMid, setPhotoMid] = useState<number | null>(null)

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const update = () => {
      setCanPrev(row.scrollLeft > 4)
      setCanNext(row.scrollLeft + row.clientWidth < row.scrollWidth - 4)
      const first = row.firstElementChild as HTMLElement | null
      if (first) setPhotoMid(first.offsetWidth / 3)
    }
    update()
    row.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(row)
    return () => {
      row.removeEventListener('scroll', update)
      ro.disconnect()
    }
  }, [articles.length, loading])

  function step(direction: 1 | -1) {
    const row = rowRef.current
    if (!row) return
    row.scrollBy({ left: direction * row.clientWidth, behavior: 'smooth' })
  }

  return (
    <div className="relative sm:px-12" role="group" aria-roledescription="carousel" aria-label={label}>
      <ul
        ref={rowRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] md:gap-6 [&::-webkit-scrollbar]:hidden"
      >
        {loading
          ? Array.from({ length: 4 }, (_, i) => (
              <li key={i} className={item}>
                <ArticleCardSkeleton />
              </li>
            ))
          : articles.map((a, i) => (
              <li key={a.id} className={item}>
                <ArticleCard {...a} eager={i < 2} />
              </li>
            ))}
      </ul>
      {!loading && photoMid != null ? (
        <>
          <button
            type="button"
            aria-label={t('railPrevious')}
            onClick={() => step(-1)}
            tabIndex={canPrev ? 0 : -1}
            aria-hidden={canPrev ? undefined : true}
            style={{ top: photoMid }}
            className={clsx(sideArrow, 'left-0 hover:-translate-x-0.5', !canPrev && 'pointer-events-none opacity-0')}
          >
            <Icon name="chevronLeft" size={36} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            aria-label={t('railNext')}
            onClick={() => step(1)}
            tabIndex={canNext ? 0 : -1}
            aria-hidden={canNext ? undefined : true}
            style={{ top: photoMid }}
            className={clsx(sideArrow, 'right-0 hover:translate-x-0.5', !canNext && 'pointer-events-none opacity-0')}
          >
            <Icon name="chevronRight" size={36} strokeWidth={1.75} />
          </button>
        </>
      ) : null}
    </div>
  )
}
