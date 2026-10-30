import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Icon } from '../../../../components/ui/Icon'
import { articleSrcSet, type ArticleImages } from '../../../../lib/articleSrcSet'
import { ARTICLE_IMAGE_ASPECT, ARTICLE_IMAGE_WIDTHS } from '../../../../constants/images'
import { useDialog } from '../../../../hooks/useDialog'

const overlayArrow =
  'absolute top-1/2 z-[1] inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-inverse-border)] bg-[var(--color-image-scrim)] text-[var(--color-inverse-text)] transition-colors hover:bg-[var(--color-overlay)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-inverse-text)]'

const stripArrow =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-border-strong)] text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface)] disabled:pointer-events-none disabled:opacity-30'

/**
 * The article photo (3:2) with on-image prev/next when there is more than one image,
 * and a thumbnail strip underneath. Click the main image for fullscreen.
 */
export function ArticleImage({
  name,
  images,
  gallery,
  variantKey,
}: {
  name: string
  /** The selected variant's image (or the article's main image). */
  images: ArticleImages
  gallery: ArticleImages[]
  variantKey: string
}) {
  const { t } = useTranslation(['catalog', 'common'])
  const [picked, setPicked] = useState<{ variantKey: string; index: number } | null>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const stripRef = useRef<HTMLUListElement>(null)
  const lightboxRef = useRef<HTMLDivElement>(null)
  const [stripOverflow, setStripOverflow] = useState(false)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  useDialog(lightboxRef, fullscreen, () => setFullscreen(false))

  const pickedIndex = picked && picked.variantKey === variantKey && picked.index < gallery.length ? picked.index : null
  const shown = pickedIndex != null ? gallery[pickedIndex] : images
  const src = shown.full ?? shown.card ?? shown.thumbnail
  const activeIndex =
    pickedIndex ?? gallery.findIndex((g) => (g.full ?? g.card) === (images.full ?? images.card))
  const current = activeIndex < 0 ? 0 : activeIndex
  const multi = gallery.length > 1

  function updateStripScrollState() {
    const el = stripRef.current
    if (!el) return
    const overflow = el.scrollWidth > el.clientWidth + 1
    setStripOverflow(overflow)
    setCanScrollLeft(el.scrollLeft > 1)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1)
  }

  useEffect(() => {
    const el = stripRef.current
    if (!el) return
    updateStripScrollState()
    const onScroll = () => updateStripScrollState()
    el.addEventListener('scroll', onScroll, { passive: true })
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateStripScrollState) : null
    ro?.observe(el)
    window.addEventListener('resize', updateStripScrollState)
    return () => {
      el.removeEventListener('scroll', onScroll)
      ro?.disconnect()
      window.removeEventListener('resize', updateStripScrollState)
    }
  }, [gallery.length])

  function select(index: number) {
    setPicked({ variantKey, index })
    const el = stripRef.current?.children[index] as HTMLElement | undefined
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }

  function stepMain(delta: number) {
    if (!multi) return
    select((current + delta + gallery.length) % gallery.length)
  }

  function scrollStrip(delta: number) {
    const el = stripRef.current
    if (!el) return
    el.scrollBy({ left: delta * Math.max(el.clientWidth * 0.7, 160), behavior: 'smooth' })
  }

  function onMainKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      stepMain(1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      stepMain(-1)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (src) setFullscreen(true)
    }
  }

  const lightbox =
    fullscreen && src && typeof document !== 'undefined'
      ? createPortal(
          <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center bg-[var(--color-overlay)] p-4 sm:p-8">
            <button
              type="button"
              className="absolute inset-0 cursor-zoom-out"
              aria-label={t('common:close')}
              onClick={() => setFullscreen(false)}
            />
            <div
              ref={lightboxRef}
              role="dialog"
              aria-modal="true"
              aria-label={name}
              tabIndex={-1}
              className="relative z-[1] max-h-full max-w-full outline-none"
            >
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                aria-label={t('common:close')}
                className="absolute -right-2 -top-2 z-[2] inline-flex size-11 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-inverse-border)] bg-[var(--color-image-scrim)] text-[var(--color-inverse-text)] sm:right-0 sm:top-0"
              >
                <Icon name="close" size={22} />
              </button>
              <img
                src={shown.full ?? shown.card ?? shown.thumbnail ?? ''}
                srcSet={articleSrcSet(shown)}
                sizes="100vw"
                alt={name}
                className="max-h-[min(92vh,56rem)] max-w-full object-contain"
              />
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <div className="-mx-[var(--gutter)] space-y-4 sm:mx-0">
      <div
        role={multi ? 'group' : undefined}
        aria-roledescription={multi ? 'carousel' : undefined}
        aria-label={multi ? t('galleryLabel') : undefined}
        className="relative overflow-hidden bg-[var(--color-surface)] sm:rounded-[var(--radius-sm)]"
        onKeyDown={onMainKeyDown}
      >
        {src ? (
          <button
            type="button"
            className="block w-full cursor-zoom-in text-left"
            onClick={() => setFullscreen(true)}
            aria-label={t('openFullscreenImage')}
          >
            <img
              src={src}
              srcSet={articleSrcSet(shown)}
              sizes="(min-width: 1024px) 58vw, 100vw"
              alt={name}
              width={ARTICLE_IMAGE_WIDTHS.full}
              height={Math.round(ARTICLE_IMAGE_WIDTHS.full / ARTICLE_IMAGE_ASPECT)}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="aspect-[3/2] w-full object-cover"
            />
          </button>
        ) : (
          <div className="flex aspect-[3/2] items-center justify-center font-display text-xl italic text-[var(--color-text-muted)]">
            {t('noImage')}
          </div>
        )}

        {multi ? (
          <>
            <button
              type="button"
              className={clsx(overlayArrow, 'left-3')}
              aria-label={t('galleryPrevious')}
              onClick={() => stepMain(-1)}
            >
              <Icon name="chevronLeft" size={20} />
            </button>
            <button
              type="button"
              className={clsx(overlayArrow, 'right-3')}
              aria-label={t('galleryNext')}
              onClick={() => stepMain(1)}
            >
              <Icon name="chevronRight" size={20} />
            </button>
          </>
        ) : null}
      </div>

      {multi ? (
        <div className="flex items-center gap-2 px-[var(--gutter)] sm:px-1" aria-label={t('galleryThumbsLabel')}>
          {stripOverflow ? (
            <button
              type="button"
              className={stripArrow}
              aria-label={t('galleryScrollPrevious')}
              disabled={!canScrollLeft}
              onClick={() => scrollStrip(-1)}
            >
              <Icon name="chevronLeft" size={18} />
            </button>
          ) : null}
          <ul
            ref={stripRef}
            className="flex min-w-0 flex-1 snap-x gap-2 overflow-x-auto scroll-smooth px-1 py-1 scroll-px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {gallery.map((g, i) => {
              const thumb = g.thumbnail ?? g.card ?? g.full
              const active = i === current
              return (
                <li key={`${thumb}-${i}`} className="w-24 shrink-0 snap-start">
                  <button
                    type="button"
                    aria-label={t('galleryImageN', { current: i + 1, total: gallery.length })}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => select(i)}
                    className={clsx(
                      'block aspect-[3/2] w-full overflow-hidden rounded-[var(--radius-sm)] bg-[var(--color-surface)] outline-offset-2',
                      active
                        ? 'ring-1 ring-[var(--color-text)] ring-offset-2 ring-offset-[var(--color-bg)]'
                        : 'opacity-70 hover:opacity-100',
                    )}
                  >
                    {thumb ? <img src={thumb} alt="" width={96} height={64} loading="lazy" className="h-full w-full object-cover" /> : null}
                  </button>
                </li>
              )
            })}
          </ul>
          {stripOverflow ? (
            <button
              type="button"
              className={stripArrow}
              aria-label={t('galleryScrollNext')}
              disabled={!canScrollRight}
              onClick={() => scrollStrip(1)}
            >
              <Icon name="chevronRight" size={18} />
            </button>
          ) : null}
        </div>
      ) : null}
      {lightbox}
    </div>
  )
}
