import { useTranslation } from 'react-i18next'
import { ButtonLink } from '../../../../components/ui/ButtonLink'

/** Editorial split on a dark band: a large photo and a short story about materials. */
export function CraftStory() {
  const { t } = useTranslation('home')

  return (
    <section aria-labelledby="home-craft-title" className="bg-[var(--color-inverse-bg)] text-[var(--color-inverse-text)]">
      <div className="container-page grid items-center gap-12 py-[var(--section-y)] lg:grid-cols-2 lg:gap-24">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-sm)] lg:aspect-[5/6]">
          <img
            src="/images/editorial-dining-1400.webp"
            alt=""
            width={1400}
            height={1050}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
        <div className="max-w-lg space-y-8">
          <p className="eyebrow text-[var(--color-inverse-muted)]">{t('craftEyebrow')}</p>
          <h2 id="home-craft-title" className="display-heading text-[length:var(--text-4xl)]">
            {t('craftHeading')}
          </h2>
          <p className="text-base leading-relaxed text-[var(--color-inverse-muted)] lg:text-lg">{t('craftBody')}</p>
          <ButtonLink to="/articles" variant="inverse">
            {t('craftCta')}
          </ButtonLink>
        </div>
      </div>
    </section>
  )
}
