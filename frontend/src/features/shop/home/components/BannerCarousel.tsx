import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Icon } from '../../../../components/ui/Icon'
import { usePrefersReducedMotion } from '../../../../hooks/usePrefersReducedMotion'
import type { BannerDto } from '../hooks/useHomeData'

const AUTOPLAY_MS = 6500
const SWIPE_PX = 40

const control =
  'inline-flex size-11 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-border-strong)] text-[var(--color-text)] transition-colors duration-[var(--duration-normal)] hover:bg-[var(--color-text)] hover:text-[var(--color-bg)]'

/**
 * Promotion banners (3:1): crossfade, swipe on touch, arrows and dots, pauses on hover/focus,
 * has a pause button, and never auto-advances when the user prefers reduced motion.
 * The 3:1 strip is too short for text on phones, so the caption sits under it there.
 */
export function BannerCarousel({ banners }: { banners: BannerDto[] }) {
  const { t } = useTranslation('home')
  const reducedMotion = usePrefersReducedMotion()
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [userPaused, setUserPaused] = useState(false)
  const pointerStart = useRef<number | null>(null)
  const count = banners.length
  const playing = count > 1 && !reducedMotion && !userPaused && !hovered && !focused

  useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS)
    return () => window.clearTimeout(id)
  }, [playing, index, count])

  if (count === 0) return null
  const current = Math.min(index, count - 1)
  const currentBanner = banners[current]
  const linkTo = (b: BannerDto) => (b.articleSlug ? `/articles/${b.articleSlug}` : '/articles')

  const go = (next: number) => setIndex((next + count) % count)

  function onPointerDown(e: PointerEvent) {
    pointerStart.current = e.clientX
  }

  function onPointerUp(e: PointerEvent) {
    if (pointerStart.current == null) return
    const dx = e.clientX - pointerStart.current
    pointerStart.current = null
    if (Math.abs(dx) >= SWIPE_PX) go(current + (dx < 0 ? 1 : -1))
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('offersEyebrow')}
      className="container-page py-[var(--section-y)]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
    >
      <div
        className="relative aspect-[3/1] touch-pan-y select-none overflow-hidden rounded-[var(--radius-sm)] bg-[var(--color-inverse-bg)] text-[var(--color-inverse-text)]"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (pointerStart.current = null)}
      >
        <div aria-live={playing ? 'off' : 'polite'}>
          {banners.map((b, i) => {
            const active = i === current
            return (
              <div
                key={b.promotionId}
                role="group"
                aria-roledescription="slide"
                aria-label={t('slideOf', { current: i + 1, total: count })}
                aria-hidden={!active}
                inert={!active}
                className={clsx(
                  'absolute inset-0 transition-opacity duration-[var(--duration-reveal)] ease-[var(--ease-luxe)]',
                  active ? 'opacity-100' : 'opacity-0',
                )}
              >
                {b.imageUrl ? (
                  <img
                    src={b.imageUrl}
                    alt=""
                    width={1800}
                    height={600}
                    loading={i === 0 ? 'eager' : 'lazy'}
                    draggable={false}
                    className={clsx(
                      'absolute inset-0 h-full w-full object-cover transition-transform duration-[2400ms] ease-[var(--ease-luxe)]',
                      active ? 'scale-100' : 'scale-[1.04]',
                    )}
                  />
                ) : null}
                {/* Tablet and up: caption over the image. */}
                <div aria-hidden="true" className="absolute inset-0 hidden bg-gradient-to-t from-[var(--color-image-scrim)] via-transparent to-transparent md:block" />
                <div className="absolute inset-x-0 bottom-0 hidden flex-col gap-2 p-8 md:flex lg:gap-3 lg:p-12">
                  <p className="eyebrow text-[var(--color-inverse-text)]/85">{t('offersEyebrow')}</p>
                  <h2 className="display-heading max-w-2xl text-[length:var(--text-3xl)]">{b.name}</h2>
                  <Link to={linkTo(b)} className="eyebrow link-underline self-start" draggable={false}>
                    {t('offersCta')}
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Phones: caption below the strip. */}
      <div className="mt-4 space-y-2 md:hidden">
        <p className="eyebrow text-[var(--color-text-muted)]">{t('offersEyebrow')}</p>
        <h2 className="display-heading text-[length:var(--text-2xl)]">{currentBanner.name}</h2>
        <Link to={linkTo(currentBanner)} className="eyebrow link-underline inline-block">
          {t('offersCta')}
        </Link>
      </div>

      {count > 1 ? (
        <div className="mt-5 flex items-center justify-between gap-4">
          <div className="flex gap-1">
            {banners.map((b, i) => (
              <button
                key={b.promotionId}
                type="button"
                aria-label={t('goToOffer', { n: i + 1 })}
                aria-current={i === current ? 'true' : undefined}
                onClick={() => go(i)}
                className="group inline-flex h-11 w-11 items-center justify-center"
              >
                <span
                  className={clsx(
                    'block h-px transition-all duration-[var(--duration-slow)] ease-[var(--ease-luxe)]',
                    i === current ? 'w-8 bg-[var(--color-text)]' : 'w-4 bg-[var(--color-border-strong)] group-hover:bg-[var(--color-text)]',
                  )}
                />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className={control} aria-label={t('previousOffer')} onClick={() => go(current - 1)}>
              <Icon name="chevronLeft" size={18} />
            </button>
            <button type="button" className={control} aria-label={t('nextOffer')} onClick={() => go(current + 1)}>
              <Icon name="chevronRight" size={18} />
            </button>
            {!reducedMotion ? (
              <button
                type="button"
                className={control}
                aria-label={userPaused ? t('playOffers') : t('pauseOffers')}
                onClick={() => setUserPaused((p) => !p)}
              >
                {userPaused ? (
                  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="currentColor">
                    <path d="M7 5l12 7-12 7z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="currentColor">
                    <path d="M7 5h3v14H7zM14 5h3v14h-3z" />
                  </svg>
                )}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  )
}
