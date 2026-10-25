import { clsx } from 'clsx'
import { useTranslation } from 'react-i18next'

const languages = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'mk', label: 'MK', name: 'Македонски' },
] as const

const control =
  'inline-flex min-h-11 items-center justify-center eyebrow transition-opacity duration-[var(--duration-normal)]'

/**
 * EN / MK picker. Buttons are labelled with each language's own name.
 * `compact` is one 44px button that switches to the other language (narrow phone headers).
 */
export function LanguageSwitch({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { t, i18n } = useTranslation('common')
  const current = i18n.language.startsWith('mk') ? 'mk' : 'en'

  if (compact) {
    const other = languages.find((l) => l.code !== current) ?? languages[0]
    return (
      <button
        type="button"
        lang={other.code}
        aria-label={`${t('language')}: ${other.name}`}
        onClick={() => void i18n.changeLanguage(other.code)}
        className={clsx(control, 'min-w-11 opacity-80 hover:opacity-100', className)}
      >
        {other.label}
      </button>
    )
  }

  return (
    <div role="group" aria-label={t('language')} className={clsx('flex items-center', className)}>
      {languages.map((lang, i) => (
        <span key={lang.code} className="flex items-center">
          {i > 0 ? <span aria-hidden="true" className="h-3 w-px bg-current opacity-30" /> : null}
          <button
            type="button"
            lang={lang.code}
            aria-label={lang.name}
            aria-pressed={current === lang.code}
            onClick={() => void i18n.changeLanguage(lang.code)}
            className={clsx(control, 'min-w-11', current === lang.code ? 'opacity-100' : 'opacity-55 hover:opacity-100')}
          >
            {lang.label}
          </button>
        </span>
      ))}
    </div>
  )
}
