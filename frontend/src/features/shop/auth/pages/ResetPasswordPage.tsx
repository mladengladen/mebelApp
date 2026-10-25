import { type FormEvent, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Alert } from '../../../../components/ui/Alert'
import { Button } from '../../../../components/ui/Button'
import { ButtonLink } from '../../../../components/ui/ButtonLink'
import { FormField } from '../../../../components/ui/FormField'
import { PasswordInput } from '../../../../components/ui/PasswordInput'
import { apiFetch } from '../../../../lib/api/client'
import { AuthLayout } from '../components/AuthLayout'

export function ResetPasswordPage() {
  const { t } = useTranslation('auth')
  const [params] = useSearchParams()
  const [password, setPassword] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)
    const token = params.get('token') ?? ''
    const res = await apiFetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword: password }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      setError(err.code ? t(`errors.${err.code}`, { defaultValue: t('errors.generic') }) : t('errors.generic'))
      setPending(false)
      return
    }
    setDone(true)
    setPending(false)
  }

  if (done) {
    return (
      <AuthLayout title={t('resetDoneTitle')}>
        <ButtonLink to="/login" variant="secondary">
          {t('goLogin')}
        </ButtonLink>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title={t('resetTitle')} lead={t('resetLead')}>
      <form className="space-y-5" onSubmit={onSubmit}>
        <FormField label={t('newPassword')} required hint={t('passwordHint')}>
          {(field) => (
            <PasswordInput
              {...field}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </FormField>
        {error ? <Alert tone="danger">{error}</Alert> : null}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {t('resetSubmit')}
        </Button>
      </form>
    </AuthLayout>
  )
}
