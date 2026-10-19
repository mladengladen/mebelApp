import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export function HomePage() {
  const { t } = useTranslation('common')
  return (
    <section className="animate-fade-up grid gap-8 md:grid-cols-[1.1fr_0.9fr] md:items-center">
      <div className="space-y-4">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">Mebel</p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--color-text)] md:text-4xl">{t('homeHeadline')}</h1>
        <p className="max-w-prose text-[var(--color-text-muted)]">{t('homeSubtext')}</p>
        <Link
          to="/articles"
          className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-contrast)] transition-colors hover:bg-[var(--color-accent-hover)]"
        >
          {t('homeCta')}
        </Link>
      </div>
      <div
        className="min-h-64 rounded-[var(--radius-lg)] bg-[linear-gradient(145deg,var(--color-surface),color-mix(in_srgb,var(--color-accent)_25%,var(--color-bg)))] shadow-[var(--shadow-sm)]"
        aria-hidden="true"
      />
    </section>
  )
}
