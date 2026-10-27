import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { FormField } from '../../../../components/ui/FormField'
import { Input } from '../../../../components/ui/Input'
import { Modal } from '../../../../components/ui/Modal'
import { PasswordInput } from '../../../../components/ui/PasswordInput'
import { useAuth } from '../../../../lib/auth/AuthContext'

type LoginErrorCode =
  | 'EmailNotVerified'
  | 'InvalidCredentials'
  | 'AccountLocked'
  | 'AccountDisabled'
  | 'ValidationFailed'
  | 'RateLimited'
  | string

type LoginErrorState = {
  code: LoginErrorCode
  message: string
}

function loginErrorTitle(code: LoginErrorCode, t: (key: string) => string): string {
  if (code === 'EmailNotVerified') return t('emailNotVerifiedTitle')
  if (code === 'AccountLocked') return t('accountLockedTitle')
  return t('loginFailedTitle')
}

/**
 * Email + password login with the error popup (and the resend-verification path).
 * Used by the login page and the checkout gate; `onSuccess` decides what happens next.
 */
export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const { t } = useTranslation('auth')
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<LoginErrorState | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)
    try {
      await login(email, password)
      onSuccess()
    } catch (err) {
      const code = ((err as { code?: string }).code ?? 'generic') as LoginErrorCode
      const message =
        code === 'EmailNotVerified'
          ? t('emailNotVerifiedBody')
          : code && code !== 'generic'
            ? t(`errors.${code}`, { defaultValue: t('errors.generic') })
            : t('errors.generic')
      setError({ code, message })
    } finally {
      setPending(false)
    }
  }

  function dismissError() {
    setError(null)
  }

  function goResendVerification() {
    setError(null)
    navigate('/resend-verification', { state: { email } })
  }

  return (
    <>
      <form className="space-y-5" onSubmit={onSubmit}>
        <FormField label={t('email')} required>
          {(field) => (
            <Input {...field} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          )}
        </FormField>
        <FormField label={t('password')} required>
          {(field) => (
            <PasswordInput
              {...field}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </FormField>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm">
          <Link to="/forgot-password" className="inline-flex min-h-11 items-center text-[var(--color-text-soft)] underline-offset-4 hover:underline">
            {t('forgotLink')}
          </Link>
          <Link
            to="/resend-verification"
            state={{ email }}
            className="inline-flex min-h-11 items-center text-[var(--color-text-soft)] underline-offset-4 hover:underline"
          >
            {t('resendLink')}
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? t('signingIn') : t('loginSubmit')}
        </Button>
      </form>

      <Modal open={error != null} title={error ? loginErrorTitle(error.code, t) : ''} onClose={dismissError}>
        {error ? (
          <div className="space-y-6">
            <p className="text-sm leading-relaxed text-[var(--color-text)]" role="alert">
              {error.message}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              {error.code === 'EmailNotVerified' ? (
                <Button type="button" className="w-full sm:w-auto" onClick={goResendVerification}>
                  {t('emailNotVerifiedCta')}
                </Button>
              ) : null}
              <Button
                type="button"
                variant={error.code === 'EmailNotVerified' ? 'secondary' : 'primary'}
                className="w-full sm:w-auto"
                onClick={dismissError}
              >
                {t('dismissError')}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
