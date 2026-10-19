import { type FormEvent, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Input } from '../../../../components/ui/Input'
import { Modal } from '../../../../components/ui/Modal'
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

export function LoginPage() {
  const { t } = useTranslation('auth')
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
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
      navigate(from, { replace: true })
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
    <div className="animate-fade-up mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">{t('loginTitle')}</h1>
      <form className="space-y-4" onSubmit={onSubmit}>
        <label className="block space-y-1 text-sm">
          <span>{t('email')}</span>
          <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('password')}</span>
          <Input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <Button type="submit" className="w-full" disabled={pending}>
          {t('loginSubmit')}
        </Button>
      </form>
      <div className="flex flex-wrap gap-3 text-sm">
        <Link to="/register">{t('goRegister')}</Link>
        <Link to="/forgot-password">{t('forgotLink')}</Link>
        <Link to="/resend-verification" state={{ email }}>{t('resendLink')}</Link>
      </div>

      <Modal open={error != null} title={error ? loginErrorTitle(error.code, t) : ''} onClose={dismissError}>
        {error ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text)]" role="alert">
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
    </div>
  )
}
