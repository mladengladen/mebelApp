import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { apiFetch } from '../../../../lib/api/client'
import { ButtonLink } from '../../../../components/ui/ButtonLink'
import { Spinner } from '../../../../components/ui/Spinner'
import { AuthLayout } from '../components/AuthLayout'

/**
 * Email links land here: /verify-email?token=…
 * Verification is done via XHR POST /api/auth/verify-email (Vite proxy works for fetch).
 * Does not use AuthProvider / refresh — works for logged-out users.
 */
export function VerifyEmailPage() {
  const { t } = useTranslation('auth')
  const [params] = useSearchParams()
  const [status, setStatus] = useState<'pending' | 'ok' | 'error'>('pending')
  const ran = useRef(false)

  useEffect(() => {
    // Optional: API-host GET redirect lands with ?status=ok|error
    const result = params.get('status')
    if (result === 'ok') {
      setStatus('ok')
      return
    }
    if (result === 'error') {
      setStatus('error')
      return
    }

    const token = params.get('token')
    if (!token) {
      setStatus('error')
      return
    }

    // Guard StrictMode double-invoke (backend is also idempotent after first success).
    if (ran.current) return
    ran.current = true

    void (async () => {
      try {
        const res = await apiFetch('/api/auth/verify-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        })
        setStatus(res.ok ? 'ok' : 'error')
      } catch {
        setStatus('error')
      }
    })()
  }, [params])

  if (status === 'pending') {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  return (
    <AuthLayout
      title={status === 'ok' ? t('verifyOkTitle') : t('verifyErrorTitle')}
      lead={status === 'ok' ? t('verifyOkBody') : t('verifyErrorBody')}
    >
      <ButtonLink to={status === 'ok' ? '/login' : '/resend-verification'} variant={status === 'ok' ? 'primary' : 'secondary'}>
        {status === 'ok' ? t('loginSubmit') : t('resendLink')}
      </ButtonLink>
    </AuthLayout>
  )
}
