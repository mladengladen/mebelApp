import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { useCart } from '../../../../lib/cart/CartContext'
import { useAuth } from '../../../../lib/auth/AuthContext'
import { apiFetch } from '../../../../lib/api/client'
import { mockFail, mockPay } from '../api/ordersApi'

export function MockPaymentPage() {
  const { t } = useTranslation('checkout')
  const [params] = useSearchParams()
  const ref = params.get('ref') ?? ''
  const navigate = useNavigate()
  const { clear } = useCart()
  const { user, authFetch } = useAuth()
  const fetcher = user ? authFetch : apiFetch
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function pay() {
    setPending(true)
    setError(null)
    try {
      const order = await mockPay(ref, fetcher)
      clear()
      navigate(`/checkout/confirmation?order=${encodeURIComponent(order.orderNumber)}`)
    } catch {
      setError(t('errors.generic'))
    } finally {
      setPending(false)
    }
  }

  async function fail() {
    setPending(true)
    setError(null)
    try {
      await mockFail(ref, fetcher)
      navigate('/checkout')
    } catch {
      setError(t('errors.generic'))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="animate-fade-up mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">{t('mockPaymentTitle')}</h1>
      <p className="text-sm text-[var(--color-text-muted)]">{t('mockPaymentBody')}</p>
      {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="button" className="w-full" disabled={!ref || pending} onClick={() => void pay()}>
          {t('pay')}
        </Button>
        <Button type="button" variant="secondary" className="w-full" disabled={!ref || pending} onClick={() => void fail()}>
          {t('fail')}
        </Button>
      </div>
    </div>
  )
}
