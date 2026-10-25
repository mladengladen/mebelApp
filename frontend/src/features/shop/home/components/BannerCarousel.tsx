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
  'inline-flex size-11 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-inverse-text)]/40 text-[var(--color-inverse-text)] transition-colors duration-[var(--duration-normal)] hover:bg-[var(--color-inverse-text)] hover:text-[var(--color-inverse-bg)]'

/**
 * Promotion banners: crossfade, swipe on touch, arrows and dots, pauses on hover/focus,
 * has a pause button, and never auto-advances when the user prefers reduced motion.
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
      className="container-page pb-[var(--section-y)]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
    >
      <div
        className="relative aspect-[4/3] touch-pan-y select-none overflow-hidden rounded-[var(--radius-sm)] bg-[var(--color-inverse-bg)] text-[var(--color-inverse-text)] md:aspect-[16/9]"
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
                    width={1600}
                    height={900}
                    loading={i === 0 ? 'eager' : 'lazy'}
                    draggable={false}
                    className={clsx(
                      'absolute inset-0 h-full w-full object-cover transition-transform duration-[2400ms] ease-[var(--ease-luxe)]',
                      active ? 'scale-100' : 'scale-[1.04]',
                    )}
                  />
                ) : null}
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[var(--color-image-scrim)] via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-6 sm:p-10 lg:p-14">
                  <p className="eyebrow text-[var(--color-inverse-text)]/85">{t('offersEyebrow')}</p>
                  <h2 className="display-heading max-w-2xl text-[length:var(--text-4xl)]">{b.name}</h2>
                  <Link
                    to={b.articleSlug ? `/articles/${b.articleSlug}` : '/articles'}
                    className="eyebrow link-underline self-start"
                    draggable={false}
                  >
                    {t('offersCta')}
                  </Link>
                </div>
              </div>
            )
          })}
        </div>

        {count > 1 ? (
          <div className="absolute bottom-6 right-6 flex items-center gap-2 sm:bottom-10 sm:right-10 lg:bottom-14 lg:right-14">
            <button type="button" className={clsx(control, 'hidden md:inline-flex')} aria-label={t('previousOffer')} onClick={() => go(current - 1)}>
              <Icon name="chevronLeft" size={18} />
            </button>
            <button type="button" className={clsx(control, 'hidden md:inline-flex')} aria-label={t('nextOffer')} onClick={() => go(current + 1)}>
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
        ) : null}
      </div>

      {count > 1 ? (
        <div className="mt-5 flex justify-center gap-1">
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
      ) : null}
    </section>
  )
}
