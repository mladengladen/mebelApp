import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Icon } from '../../../../components/ui/Icon'
import { articleSrcSet, type ArticleImages } from '../../../../lib/articleSrcSet'
import { ARTICLE_IMAGE_ASPECT, ARTICLE_IMAGE_WIDTHS } from '../../../../constants/images'
import { useDialog } from '../../../../hooks/useDialog'

// Bare ‹ › chevrons on the photo's edges, in a soft ink (darker on hover). The 48px button is the tap area.
const sideArrow =
  'absolute top-1/2 z-[2] inline-flex size-12 -translate-y-1/2 items-center justify-center text-[color-mix(in_srgb,var(--color-text)_55%,transparent)] transition-[transform,color] hover:text-[color-mix(in_srgb,var(--color-text)_85%,transparent)] duration-[var(--duration-normal)] ease-[var(--ease-out)] active:scale-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-text)]'

const stripArrow =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-border-strong)] text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface)] disabled:pointer-events-none disabled:opacity-30'

/** Share of the photo's width a drag or swipe must travel to change slides. */
const SWIPE_THRESHOLD = 0.15

/**
 * The article photos (3:2) as a slideshow: the slides sit side by side and the track glides to the
 * next one (the ‹ › chevrons on its edges, thumbnails, keyboard, or a drag / swipe).
 * Thumbnails sit underneath on phones and tablets, and in a column to the right on wide screens
 * (it scrolls inside the photo's height, so it never makes the gallery taller). Click for fullscreen.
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

  // The selected variant's photo is normally one of the gallery's; if not, it leads as an extra slide.
  const variantInGallery = gallery.findIndex((g) => (g.full ?? g.card) === (images.full ?? images.card))
  const lead = variantInGallery < 0 && (images.full ?? images.card ?? images.thumbnail) ? 1 : 0
  const slides = lead ? [images, ...gallery] : gallery.length ? gallery : [images]
  const pickedIndex = picked && picked.variantKey === variantKey && picked.index < slides.length ? picked.index : null
  const index = pickedIndex ?? (lead ? 0 : Math.max(variantInGallery, 0))
  const shown = slides[index] ?? images
  const src = shown.full ?? shown.card ?? shown.thumbnail
  /** The active thumbnail (thumbnails list the gallery only). */
  const current = index - lead
  const multi = slides.length > 1

  // Drag / swipe: the track follows the pointer sideways, then settles on the nearest slide.
  const viewportRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; axis: 'x' | 'y' | null } | null>(null)
  const suppressClick = useRef(false)
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)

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

  /** Go to a slide (an index into `slides`) and keep its thumbnail in view. */
  function goTo(next: number) {
    setPicked({ variantKey, index: next })
    const el = stripRef.current?.children[next - lead] as HTMLElement | undefined
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }

  function stepMain(delta: number) {
    if (!multi) return
    goTo((index + delta + slides.length) % slides.length)
  }

  function scrollStrip(delta: number) {
    const el = stripRef.current
    if (!el) return
    el.scrollBy({ left: delta * Math.max(el.clientWidth * 0.7, 160), behavior: 'smooth' })
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!multi || (e.pointerType === 'mouse' && e.button !== 0)) return
    drag.current = { x: e.clientX, y: e.clientY, axis: null }
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.axis && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      // Mostly sideways: a slide drag. Mostly up or down: leave it to page scrolling.
      d.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      if (d.axis === 'x') {
        e.currentTarget.setPointerCapture(e.pointerId)
        setDragging(true)
      }
    }
    if (d.axis === 'x') setDragX(dx)
  }

  function onPointerEnd() {
    const d = drag.current
    drag.current = null
    if (d?.axis !== 'x') return
    const width = viewportRef.current?.offsetWidth ?? 1
    if (dragX < -width * SWIPE_THRESHOLD) stepMain(1)
    else if (dragX > width * SWIPE_THRESHOLD) stepMain(-1)
    suppressClick.current = Math.abs(dragX) > 6
    setDragX(0)
    setDragging(false)
  }

  // A drag ends with a click on the photo; it must not also open fullscreen.
  function onClickCapture(e: MouseEvent) {
    if (!suppressClick.current) return
    suppressClick.current = false
    e.preventDefault()
    e.stopPropagation()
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
    <div
      className={clsx(
        'space-y-3 sm:space-y-4',
        gallery.length > 1 && 'xl:grid xl:grid-cols-[minmax(0,1fr)_5.5rem] xl:gap-4 xl:space-y-0',
      )}
    >
      <div
        role={multi ? 'group' : undefined}
        aria-roledescription={multi ? 'carousel' : undefined}
        aria-label={multi ? t('galleryLabel') : undefined}
        className="relative overflow-hidden rounded-[var(--radius-md)] bg-[var(--color-surface)] xl:col-start-1 xl:row-start-1"
        onKeyDown={onMainKeyDown}
      >
        {src ? (
          <div
            ref={viewportRef}
            className={clsx('touch-pan-y select-none', multi && (dragging ? 'cursor-grabbing' : 'cursor-grab'))}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onClickCapture={onClickCapture}
          >
            <ul
              className={clsx(
                'flex will-change-transform motion-reduce:transition-none',
                // A slow, soft glide; none while a finger or the mouse is moving the track.
                !dragging && 'transition-transform duration-[800ms] ease-[var(--ease-luxe)]',
              )}
              style={{ transform: `translate3d(calc(${-index * 100}% + ${dragX}px), 0, 0)` }}
            >
              {slides.map((slide, i) => {
                const slideSrc = slide.full ?? slide.card ?? slide.thumbnail
                const isCurrent = i === index
                return (
                  <li key={`${slideSrc}-${i}`} className="w-full shrink-0" aria-hidden={isCurrent ? undefined : true} inert={!isCurrent}>
                    <button
                      type="button"
                      className={clsx('block w-full text-left', multi ? 'cursor-[inherit]' : 'cursor-zoom-in')}
                      onClick={() => setFullscreen(true)}
                      aria-label={t('openFullscreenImage')}
                    >
                      {slideSrc ? (
                        <img
                          src={slideSrc}
                          srcSet={articleSrcSet(slide)}
                          sizes="(min-width: 1024px) 60vw, 100vw"
                          alt={isCurrent ? name : ''}
                          width={ARTICLE_IMAGE_WIDTHS.full}
                          height={Math.round(ARTICLE_IMAGE_WIDTHS.full / ARTICLE_IMAGE_ASPECT)}
                          // The current and neighbouring slides load right away, so a glide never reveals a blank.
                          loading={Math.abs(i - index) <= 1 ? 'eager' : 'lazy'}
                          fetchPriority={i === 0 ? 'high' : undefined}
                          decoding="async"
                          draggable={false}
                          className="aspect-[3/2] w-full object-cover"
                        />
                      ) : (
                        <span className="flex aspect-[3/2] items-center justify-center font-display text-xl italic text-[var(--color-text-muted)]">
                          {t('noImage')}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ) : (
          <div className="flex aspect-[3/2] items-center justify-center font-display text-xl italic text-[var(--color-text-muted)]">
            {t('noImage')}
          </div>
        )}

        {multi ? (
          <>
            <button type="button" className={clsx(sideArrow, 'left-1 hover:-translate-x-0.5 sm:left-2')} aria-label={t('galleryPrevious')} onClick={() => stepMain(-1)}>
              <Icon name="chevronLeft" size={36} strokeWidth={1.75} />
            </button>
            <button type="button" className={clsx(sideArrow, 'right-1 hover:translate-x-0.5 sm:right-2')} aria-label={t('galleryNext')} onClick={() => stepMain(1)}>
              <Icon name="chevronRight" size={36} strokeWidth={1.75} />
            </button>
          </>
        ) : null}
      </div>

      {gallery.length > 1 ? (
        <div
          className="flex items-center gap-2 xl:relative xl:col-start-2 xl:row-start-1 xl:block"
          aria-label={t('galleryThumbsLabel')}
        >
          {stripOverflow ? (
            <button
              type="button"
              className={clsx(stripArrow, 'xl:hidden')}
              aria-label={t('galleryScrollPrevious')}
              disabled={!canScrollLeft}
              onClick={() => scrollStrip(-1)}
            >
              <Icon name="chevronLeft" size={18} />
            </button>
          ) : null}
          <ul
            ref={stripRef}
            className="flex min-w-0 flex-1 snap-x gap-2 overflow-x-auto scroll-smooth px-1 py-1 scroll-px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden xl:absolute xl:inset-0 xl:snap-y xl:flex-col xl:gap-3 xl:overflow-y-auto xl:overflow-x-hidden xl:scroll-py-1"
          >
            {gallery.map((g, i) => {
              const thumb = g.thumbnail ?? g.card ?? g.full
              const active = i === current
              return (
                <li key={`${thumb}-${i}`} className="w-24 shrink-0 snap-start xl:w-full">
                  <button
                    type="button"
                    aria-label={t('galleryImageN', { current: i + 1, total: gallery.length })}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => goTo(i + lead)}
                    className={clsx(
                      'block aspect-[3/2] w-full overflow-hidden rounded-[var(--radius-sm)] bg-[var(--color-surface)] outline-offset-2 transition-opacity duration-[var(--duration-normal)]',
                      active
                        ? 'ring-1 ring-[var(--color-text)] ring-offset-2 ring-offset-[var(--color-bg)]'
                        : 'opacity-60 hover:opacity-100',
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
              className={clsx(stripArrow, 'xl:hidden')}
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
