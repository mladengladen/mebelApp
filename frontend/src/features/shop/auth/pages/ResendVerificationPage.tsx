import { type FormEvent, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Input } from '../../../../components/ui/Input'
import { apiFetch } from '../../../../lib/api/client'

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
      <div className="animate-fade-up mx-auto max-w-md space-y-4">
        <h1 className="text-2xl font-semibold">{t('resendDoneTitle')}</h1>
        <p className="text-[var(--color-text-muted)]">{t('resendDoneBody')}</p>
        <Link to="/login">{t('goLogin')}</Link>
      </div>
    )
  }

  return (
    <div className="animate-fade-up mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">{t('resendTitle')}</h1>
      <form className="space-y-4" onSubmit={onSubmit}>
        <label className="block space-y-1 text-sm">
          <span>{t('email')}</span>
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {error ? (
          <p className="text-sm text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="w-full" disabled={pending}>
          {t('resendSubmit')}
        </Button>
      </form>
    </div>
  )
}
