import { type FormEvent, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Input } from '../../../../components/ui/Input'
import { useAuth } from '../../../../lib/auth/AuthContext'

export function LoginPage() {
  const { t } = useTranslation('auth')
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(code ? t(`errors.${code}`, { defaultValue: t('errors.generic') }) : t('errors.generic'))
    } finally {
      setPending(false)
    }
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
          <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error ? <p className="text-sm text-[var(--color-danger)]" role="alert">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={pending}>
          {t('loginSubmit')}
        </Button>
      </form>
      <div className="flex flex-wrap gap-3 text-sm">
        <Link to="/register">{t('goRegister')}</Link>
        <Link to="/forgot-password">{t('forgotLink')}</Link>
        <Link to="/resend-verification">{t('resendLink')}</Link>
      </div>
    </div>
  )
}
