import { useTranslation } from 'react-i18next'

/** Brand statement. */
export function HomeIntro() {
  const { t } = useTranslation('home')

  return (
    <section aria-labelledby="home-intro-title" className="container-page py-[var(--section-y)]">
      <div className="mx-auto max-w-4xl text-center">
        <h2 id="home-intro-title" className="eyebrow text-[var(--color-text-muted)]">
          {t('introEyebrow')}
        </h2>
        <p className="display-heading mt-8 text-[length:var(--text-3xl)] text-[var(--color-text-soft)]">{t('introStatement')}</p>
      </div>
    </section>
  )
}
