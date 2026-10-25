import { useTranslation } from 'react-i18next'
import { ButtonLink } from '../../../../components/ui/ButtonLink'
import { Icon } from '../../../../components/ui/Icon'

/** Full-bleed hero photo under the transparent header. Text from i18n, image from frontend assets. */
export function HomeHero() {
  const { t } = useTranslation(['common', 'home'])

  return (
    <section
      aria-labelledby="home-hero-title"
      className="relative -mt-[var(--header-h)] flex min-h-[88svh] items-end overflow-hidden bg-[var(--color-inverse-bg)] text-[var(--color-inverse-text)] lg:min-h-[94svh]"
    >
      <picture className="absolute inset-0">
        <source media="(max-width: 767px)" srcSet="/images/hero-living-1080.webp" width={1080} height={1440} />
        <img
          src="/images/hero-living-1920.webp"
          alt=""
          width={1920}
          height={1280}
          fetchPriority="high"
          decoding="async"
          className="animate-hero-zoom h-full w-full object-cover object-[50%_40%]"
        />
      </picture>
      {/* Top scrim keeps the header legible; bottom scrim carries the headline. */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[var(--color-image-scrim)] to-transparent" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[var(--color-image-scrim)] via-transparent to-transparent" />
      <div aria-hidden="true" className="absolute inset-0 hidden bg-gradient-to-r from-[var(--color-image-scrim)] via-transparent to-transparent lg:block" />

      <div className="container-page relative pb-14 pt-32 lg:pb-24">
        <div className="max-w-3xl space-y-6 lg:space-y-8">
          <p className="eyebrow animate-fade-up text-[var(--color-inverse-text)]/85">{t('home:heroEyebrow')}</p>
          <h1
            id="home-hero-title"
            className="display-heading animate-fade-up text-[length:var(--text-display)] [animation-delay:120ms]"
          >
            {t('common:homeHeadline')}
          </h1>
          <p className="animate-fade-up max-w-xl text-base leading-relaxed text-[var(--color-inverse-text)]/85 [animation-delay:240ms] lg:text-lg">
            {t('common:homeSubtext')}
          </p>
          <div className="animate-fade-up pt-2 [animation-delay:360ms]">
            <ButtonLink to="/articles" variant="inverse" size="lg">
              {t('common:homeCta')}
              <Icon name="arrowRight" size={16} />
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  )
}
