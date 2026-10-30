import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { ButtonLink } from '../../../../components/ui/ButtonLink'
import { Icon } from '../../../../components/ui/Icon'
import { SectionHeading } from '../../../../components/ui/SectionHeading'
import { usePrefersReducedMotion } from '../../../../hooks/usePrefersReducedMotion'
import type { BannerDto } from '../hooks/useHomeData'

const AUTOPLAY_MS = 6500
/** Share of the banner's width a drag or swipe must travel to change slides. */
const SWIPE_THRESHOLD = 0.15

// Bare ‹ › on the banner's edges, in ivory with a soft shadow so they read on light and dark photos.
const edgeArrow =
  'absolute top-1/2 z-[2] inline-flex size-12 -translate-y-1/2 items-center justify-center text-[var(--color-inverse-text)] [filter:drop-shadow(0_1px_2px_color-mix(in_srgb,var(--color-inverse-bg)_50%,transparent))] transition-transform duration-[var(--duration-normal)] ease-[var(--ease-out)] active:scale-90'

/**
 * Promotions section: heading, then the banners (3:1) as a slideshow like the article photos. The
 * banners sit side by side and the track glides to the next one; a finger or the mouse drags it,
 * and it settles on the nearest banner. Auto-advances, pauses on hover / focus / drag, and never
 * auto-advances when the user prefers reduced motion.
 * The 3:1 strip is too short for text on phones, so the caption sits under it there.
 */
export function BannerCarousel({ banners }: { banners: BannerDto[] }) {
  const { t } = useTranslation('home')
  const reducedMotion = usePrefersReducedMotion()
  // An ever-growing position, not an index: the strip only ever moves one way per step, so the
  // last banner is followed by the first coming in from the right (banner shown = pos mod count).
  const [pos, setPos] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const viewportRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; axis: 'x' | 'y' | null } | null>(null)
  const suppressClick = useRef(false)
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const count = banners.length
  const playing = count > 1 && !reducedMotion && !hovered && !focused && !dragging

  useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => setPos((p) => p + 1), AUTOPLAY_MS)
    return () => window.clearTimeout(id)
  }, [playing, pos, count])

  if (count === 0) return null
  const mod = (n: number) => ((n % count) + count) % count
  const current = mod(pos)
  // The banners at positions pos-2 … pos+2 are laid out side by side; the rest are not needed yet.
  const slots = count > 1 ? [pos - 2, pos - 1, pos, pos + 1, pos + 2] : [0]
  const currentBanner = banners[current]
  const linkTo = (b: BannerDto) => (b.articleSlug ? `/articles/${b.articleSlug}` : '/articles')

  /** Step by one banner. */
  const step = (delta: 1 | -1) => setPos((p) => p + delta)
  /** Jump to banner i the short way round (a dot click). */
  const goTo = (i: number) =>
    setPos((p) => {
      let delta = mod(i) - mod(p)
      if (delta > count / 2) delta -= count
      else if (delta < -count / 2) delta += count
      return p + delta
    })

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (count < 2 || (e.pointerType === 'mouse' && e.button !== 0)) return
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
    if (dragX < -width * SWIPE_THRESHOLD) step(1)
    else if (dragX > width * SWIPE_THRESHOLD) step(-1)
    suppressClick.current = Math.abs(dragX) > 6
    setDragX(0)
    setDragging(false)
  }

  // A drag that ends on the Discover button must not also follow its link.
  function onClickCapture(e: MouseEvent) {
    if (!suppressClick.current) return
    suppressClick.current = false
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-labelledby="home-offers-title"
      className="container-page pt-[var(--section-y)]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
    >
      <SectionHeading id="home-offers-title" title={t('offersTitle')} className="mb-8 lg:mb-10" />
      <div className="relative aspect-[3/1] overflow-hidden rounded-[var(--radius-sm)] bg-[var(--color-inverse-bg)] text-[var(--color-inverse-text)]">
        <div
          ref={viewportRef}
          className={clsx('h-full touch-pan-y select-none', count > 1 && (dragging ? 'cursor-grabbing' : 'cursor-grab'))}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onClickCapture={onClickCapture}
        >
          <div
            aria-live={playing ? 'off' : 'polite'}
            className={clsx(
              'relative h-full will-change-transform motion-reduce:transition-none',
              // A slow, soft glide; none while a finger or the mouse is moving the track.
              !dragging && 'transition-transform duration-[900ms] ease-[var(--ease-luxe)]',
            )}
            style={{ transform: `translate3d(calc(${-pos * 100}% + ${dragX}px), 0, 0)` }}
          >
            {slots.map((slot) => {
              const i = mod(slot)
              const b = banners[i]
              const active = slot === pos
              return (
                <div
                  key={slot}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={t('slideOf', { current: i + 1, total: count })}
                  aria-hidden={!active}
                  inert={!active}
                  className="absolute inset-y-0 h-full w-full"
                  style={{ left: `${slot * 100}%` }}
                >
                  {b.imageUrl ? (
                    <img
                      src={b.imageUrl}
                      alt=""
                      width={1800}
                      height={600}
                      // The current and neighbouring banners load right away, so a glide never reveals a blank.
                      loading="eager"
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : null}
                  {/* Tablet and up: caption over the image. */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 hidden bg-gradient-to-tr from-[color-mix(in_srgb,var(--color-inverse-bg)_78%,transparent)] via-[color-mix(in_srgb,var(--color-inverse-bg)_25%,transparent)] via-45% to-transparent md:block"
                  />
                  <div className="absolute inset-x-0 bottom-0 hidden flex-col items-start gap-4 p-8 md:flex lg:gap-5 lg:p-12">
                    <h3 className="display-heading max-w-2xl text-[length:var(--text-3xl)] font-medium">{b.name}</h3>
                    <ButtonLink to={linkTo(b)} variant="inverse" size="sm" className="rounded-[var(--radius-full)]!" draggable={false}>
                      {t('offersCta')}
                      <Icon name="arrowRight" size={14} />
                    </ButtonLink>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {count > 1 ? (
          <>
            {/* On the banner, like the article photos: ‹ › on the edges, dots at the bottom. */}
            <button type="button" className={clsx(edgeArrow, 'left-1 hover:-translate-x-0.5 sm:left-2')} aria-label={t('previousOffer')} onClick={() => step(-1)}>
              <Icon name="chevronLeft" size={36} strokeWidth={1.75} />
            </button>
            <button type="button" className={clsx(edgeArrow, 'right-1 hover:translate-x-0.5 sm:right-2')} aria-label={t('nextOffer')} onClick={() => step(1)}>
              <Icon name="chevronRight" size={36} strokeWidth={1.75} />
            </button>
            <div className="absolute inset-x-0 bottom-0 z-[2] flex justify-center md:bottom-2">
              {banners.map((b, i) => (
                <button
                  key={b.promotionId}
                  type="button"
                  aria-label={t('goToOffer', { n: i + 1 })}
                  aria-current={i === current ? 'true' : undefined}
                  onClick={() => goTo(i)}
                  className="group inline-flex size-11 items-center justify-center"
                >
                  <span
                    className={clsx(
                      'block h-1.5 rounded-[var(--radius-full)] transition-all duration-[var(--duration-slow)] ease-[var(--ease-luxe)]',
                      i === current
                        ? 'w-6 bg-[var(--color-inverse-text)]'
                        : 'w-1.5 bg-[color-mix(in_srgb,var(--color-inverse-text)_55%,transparent)] group-hover:bg-[var(--color-inverse-text)]',
                    )}
                  />
                </button>
              ))}
            </div>
          </>
        ) : null}
      </div>

      {/* Phones: caption below the strip. */}
      <div className="mt-4 flex flex-col items-start gap-3 md:hidden">
        <h3 className="display-heading text-[length:var(--text-2xl)]">{currentBanner.name}</h3>
        <ButtonLink to={linkTo(currentBanner)} size="sm" className="rounded-[var(--radius-full)]!">
          {t('offersCta')}
          <Icon name="arrowRight" size={14} />
        </ButtonLink>
      </div>
    </section>
  )
}
