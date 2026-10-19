import { type FormEvent, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Input } from '../../../../components/ui/Input'
import { apiFetch } from '../../../../lib/api/client'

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
      <div className="animate-fade-up mx-auto max-w-md space-y-4">
        <h1 className="text-2xl font-semibold">{t('resetDoneTitle')}</h1>
        <Link to="/login">{t('goLogin')}</Link>
      </div>
    )
  }

  return (
    <div className="animate-fade-up mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">{t('resetTitle')}</h1>
      <form className="space-y-4" onSubmit={onSubmit}>
        <label className="block space-y-1 text-sm">
          <span>{t('newPassword')}</span>
          <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={pending}>
          {t('resetSubmit')}
        </Button>
      </form>
    </div>
  )
}
