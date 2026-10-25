import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { ButtonLink } from '../../../../components/ui/ButtonLink'
import { FormField } from '../../../../components/ui/FormField'
import { Input } from '../../../../components/ui/Input'
import { apiFetch } from '../../../../lib/api/client'
import { AuthLayout } from '../components/AuthLayout'

export function ForgotPasswordPage() {
  const { t } = useTranslation('auth')
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setPending(true)
    await apiFetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    setDone(true)
    setPending(false)
  }

  if (done) {
    return (
      <AuthLayout title={t('forgotDoneTitle')} lead={t('forgotDoneBody')}>
        <ButtonLink to="/login" variant="secondary">
          {t('goLogin')}
        </ButtonLink>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title={t('forgotTitle')}
      lead={t('forgotLead')}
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
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {t('forgotSubmit')}
        </Button>
      </form>
    </AuthLayout>
  )
}
