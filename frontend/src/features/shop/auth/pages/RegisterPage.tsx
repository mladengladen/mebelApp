import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../../../../components/seo/Seo'
import { Alert } from '../../../../components/ui/Alert'
import { Button } from '../../../../components/ui/Button'
import { ButtonLink } from '../../../../components/ui/ButtonLink'
import { FormField } from '../../../../components/ui/FormField'
import { Input } from '../../../../components/ui/Input'
import { PasswordInput } from '../../../../components/ui/PasswordInput'
import { useAuth } from '../../../../lib/auth/AuthContext'
import { AuthLayout } from '../components/AuthLayout'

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
      <AuthLayout title={t('registerDoneTitle')} lead={t('registerDoneBody')}>
        <ButtonLink to="/login" variant="secondary">
          {t('goLogin')}
        </ButtonLink>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title={t('registerTitle')}
      lead={t('registerLead')}
      footer={
        <p>
          {t('haveAccount')}{' '}
          <Link to="/login" className="font-medium text-[var(--color-text)] underline underline-offset-4">
            {t('loginSubmit')}
          </Link>
        </p>
      }
    >
      <Seo title={`${t('registerTitle')} — Mebel`} />
      <form className="space-y-5" onSubmit={onSubmit}>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label={t('firstName')} required>
            {(field) => <Input {...field} required value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" />}
          </FormField>
          <FormField label={t('lastName')} required>
            {(field) => <Input {...field} required value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" />}
          </FormField>
        </div>
        <FormField label={t('email')} required>
          {(field) => (
            <Input {...field} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          )}
        </FormField>
        <FormField label={t('password')} required hint={t('passwordHint')}>
          {(field) => (
            <PasswordInput
              {...field}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          )}
        </FormField>
        {error ? <Alert tone="danger">{error}</Alert> : null}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {t('registerSubmit')}
        </Button>
      </form>
    </AuthLayout>
  )
}
