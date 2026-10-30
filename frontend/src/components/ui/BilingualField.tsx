import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Input } from './Input'
import { Textarea } from './Textarea'

type Lang = 'mk' | 'en'

/**
 * One input for a Macedonian + English value, with an MK / EN toggle above it.
 * When `required`, both languages must be filled; the toggle shows a dot when a language is empty.
 */
export function BilingualField({
  label,
  mk,
  en,
  onMkChange,
  onEnChange,
  onMkBlur,
  multiline = false,
  required = false,
  error,
  hint,
  placeholder,
  className,
}: {
  label: ReactNode
  mk: string
  en: string
  onMkChange: (value: string) => void
  onEnChange: (value: string) => void
  /** Fired when the Macedonian input loses focus (used to fill the English text by translation). */
  onMkBlur?: () => void
  multiline?: boolean
  required?: boolean
  error?: string | null
  hint?: ReactNode
  placeholder?: string
  className?: string
}) {
  const { t, i18n } = useTranslation('admin')
  const id = useId()
  const [picked, setLang] = useState<Lang>(i18n.language.startsWith('mk') ? 'mk' : 'en')
  // Surface the language that failed validation when the other is filled.
  const lang: Lang =
    error && !mk.trim() ? 'mk' : error && mk.trim() && !en.trim() ? 'en' : picked
  const errorId = error ? `${id}-error` : undefined
  const hintId = hint ? `${id}-hint` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  const isMk = lang === 'mk'
  // Not the native `required`: it would test whichever language is showing. Parents validate on submit.
  const common = {
    id: `${id}-input`,
    'aria-describedby': describedBy,
    'aria-invalid': error ? true : undefined,
    'aria-required': required ? true : undefined,
    placeholder,
    lang,
  }

  return (
    <div className={className}>
      <div className="mb-2 flex items-end justify-between gap-3">
        <label htmlFor={`${id}-input`} className="text-xs font-medium tracking-wide text-[var(--color-text-soft)]">
          {label} <span className="text-[var(--color-text-muted)]">({lang.toUpperCase()})</span>
          {required ? (
            <span aria-hidden="true" className="ml-0.5 text-[var(--color-accent)]">
              *
            </span>
          ) : null}
        </label>
        <div role="group" aria-label={t('languageToggle')} className="inline-flex overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border-strong)]">
          {(['mk', 'en'] as const).map((code) => {
            const otherEmpty = code === 'mk' ? !mk.trim() : !en.trim()
            return (
              <button
                key={code}
                type="button"
                aria-pressed={lang === code}
                onClick={() => setLang(code)}
                className={clsx(
                  'relative inline-flex min-h-11 min-w-11 items-center justify-center px-3 text-xs font-semibold tracking-wide',
                  lang === code
                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                    : 'text-[var(--color-text-soft)] hover:bg-[var(--color-surface)]',
                )}
              >
                {code.toUpperCase()}
                {otherEmpty ? (
                  <>
                    <span aria-hidden="true" className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-[var(--color-accent)]" />
                    <span className="sr-only">{t('languageEmpty')}</span>
                  </>
                ) : null}
              </button>
            )
          })}
        </div>
      </div>
      {multiline ? (
        <Textarea
          {...common}
          value={isMk ? mk : en}
          onChange={(e) => (isMk ? onMkChange(e.target.value) : onEnChange(e.target.value))}
          onBlur={isMk ? onMkBlur : undefined}
        />
      ) : (
        <Input
          {...common}
          value={isMk ? mk : en}
          onChange={(e) => (isMk ? onMkChange(e.target.value) : onEnChange(e.target.value))}
          onBlur={isMk ? onMkBlur : undefined}
        />
      )}
      {hint ? (
        <p id={hintId} className="mt-2 text-xs text-[var(--color-text-muted)]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="mt-2 text-xs text-[var(--color-danger)]">
          {error}
        </p>
      ) : null}
    </div>
  )
}
