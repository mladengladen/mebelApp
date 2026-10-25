import { type FormEvent, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Alert } from '../../../../components/ui/Alert'
import { Button } from '../../../../components/ui/Button'
import { ButtonLink } from '../../../../components/ui/ButtonLink'
import { FormField } from '../../../../components/ui/FormField'
import { Input } from '../../../../components/ui/Input'
import { apiFetch } from '../../../../lib/api/client'
import { AuthLayout } from '../components/AuthLayout'

export function ResendVerificationPage() {
  const { t } = useTranslation('auth')
  const location = useLocation()
  const prefillEmail = (location.state as { email?: string } | null)?.email ?? ''
  const [email, setEmail] = useState(prefillEmail)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)
    const res = await apiFetch('/api/auth/resend-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    setPending(false)
    if (res.status === 429) {
      setError(t('errors.RateLimited'))
      return
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      setError(err.code === 'RateLimited' ? t('errors.RateLimited') : t('errors.generic'))
      return
    }
    setDone(true)
  }

  if (done) {
    return (
      <AuthLayout title={t('resendDoneTitle')} lead={t('resendDoneBody')}>
        <ButtonLink to="/login" variant="secondary">
          {t('goLogin')}
        </ButtonLink>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title={t('resendTitle')}
      lead={t('resendLead')}
      footer={
        <Link to="/login" className="underline underline-offset-4 hover:text-[var(--color-text)]">
          {t('goLogin')}
        </Link>
      }
    >
      <form className="space-y-5" onSubmit={onSubmit}>
        <FormField label={t('email')} required>
          {(field) => (
            <Input {...field} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          )}
        </FormField>
        {error ? <Alert tone="danger">{error}</Alert> : null}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {t('resendSubmit')}
        </Button>
      </form>
    </AuthLayout>
  )
}
