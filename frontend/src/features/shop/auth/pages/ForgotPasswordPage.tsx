import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Input } from '../../../../components/ui/Input'
import { apiFetch } from '../../../../lib/api/client'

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
      <div className="animate-fade-up mx-auto max-w-md space-y-4">
        <h1 className="text-2xl font-semibold">{t('forgotDoneTitle')}</h1>
        <p className="text-[var(--color-text-muted)]">{t('forgotDoneBody')}</p>
        <Link to="/login">{t('goLogin')}</Link>
      </div>
    )
  }

  return (
    <div className="animate-fade-up mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">{t('forgotTitle')}</h1>
      <form className="space-y-4" onSubmit={onSubmit}>
        <label className="block space-y-1 text-sm">
          <span>{t('email')}</span>
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <Button type="submit" className="w-full" disabled={pending}>
          {t('forgotSubmit')}
        </Button>
      </form>
    </div>
  )
}
