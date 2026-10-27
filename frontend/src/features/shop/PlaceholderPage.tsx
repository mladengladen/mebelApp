import { useTranslation } from 'react-i18next'

export function PlaceholderPage({ titleKey }: { titleKey: string }) {
  const { t } = useTranslation('common')
  return (
    <div className="animate-fade-up space-y-2">
      <h1 className="text-2xl font-semibold">{t(titleKey)}</h1>
      <p className="text-[var(--color-text-muted)]">{t('placeholderPage')}</p>
    </div>
  )
}
