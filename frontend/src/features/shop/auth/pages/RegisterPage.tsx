import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Input } from '../../../../components/ui/Input'
import { useAuth } from '../../../../lib/auth/AuthContext'

export function RegisterPage() {
  const { t, i18n } = useTranslation('auth')
  const { register } = useAuth()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)
    try {
      await register({
        firstName,
        lastName,
        email,
        password,
        preferredLanguage: i18n.language.startsWith('mk') ? 'mk' : 'en',
      })
      setDone(true)
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(code ? t(`errors.${code}`, { defaultValue: t('errors.generic') }) : t('errors.generic'))
    } finally {
      setPending(false)
    }
  }

  if (done) {
    return (
      <div className="animate-fade-up mx-auto max-w-md space-y-4">
        <h1 className="text-2xl font-semibold">{t('registerDoneTitle')}</h1>
        <p className="text-[var(--color-text-muted)]">{t('registerDoneBody')}</p>
        <Link to="/login" className="text-[var(--color-accent)]">
          {t('goLogin')}
        </Link>
      </div>
    )
  }

  return (
    <div className="animate-fade-up mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">{t('registerTitle')}</h1>
      <form className="space-y-4" onSubmit={onSubmit}>
        <label className="block space-y-1 text-sm">
          <span>{t('firstName')}</span>
          <Input required value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('lastName')}</span>
          <Input required value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('email')}</span>
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('password')}</span>
          <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </label>
        {error ? <p className="text-sm text-[var(--color-danger)]" role="alert">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={pending}>
          {t('registerSubmit')}
        </Button>
      </form>
      <Link to="/login" className="text-sm">
        {t('goLogin')}
      </Link>
    </div>
  )
}
