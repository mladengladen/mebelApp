import { clsx } from 'clsx'
import { useTranslation } from 'react-i18next'

export function Spinner({ className }: { className?: string }) {
  const { t } = useTranslation('common')
  return (
    <span
      role="status"
      aria-label={t('loading')}
      className={clsx(
        'inline-block size-5 animate-spin rounded-full border border-[var(--color-border)] border-t-[var(--color-text)]',
        className,
      )}
    />
  )
}
