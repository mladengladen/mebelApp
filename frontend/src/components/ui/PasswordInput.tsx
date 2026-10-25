import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Input, type InputProps } from './Input'

/** Password field with a Show / Hide toggle. */
export function PasswordInput(props: Omit<InputProps, 'type'>) {
  const { t } = useTranslation('auth')
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className="pr-20" />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-pressed={visible}
        aria-label={visible ? t('hidePassword') : t('showPassword')}
        className="eyebrow absolute inset-y-0 right-0 inline-flex min-w-16 items-center justify-center px-3 text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
      >
        {visible ? t('hide') : t('show')}
      </button>
    </div>
  )
}
