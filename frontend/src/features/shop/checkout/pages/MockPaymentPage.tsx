import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../../../../components/seo/Seo'
import { Alert } from '../../../../components/ui/Alert'
import { Button } from '../../../../components/ui/Button'
import { Icon } from '../../../../components/ui/Icon'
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
    <div className="mx-auto max-w-lg py-6 lg:py-16">
      <Seo title={`${t('mockPaymentTitle')} — Mebel`} />
      <div className="animate-fade-up rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-8 sm:p-12">
        <div className="flex items-center justify-between gap-4">
          <p className="eyebrow text-[var(--color-text-muted)]">{t('mockPaymentEyebrow')}</p>
          <Icon name="lock" size={18} className="text-[var(--color-text-muted)]" />
        </div>
        <h1 className="display-heading mt-4 text-[length:var(--text-3xl)]">{t('mockPaymentTitle')}</h1>
        <p className="mt-4 text-sm leading-relaxed text-[var(--color-text-soft)]">{t('mockPaymentBody')}</p>
        {ref ? (
          <p className="mt-6 flex items-baseline justify-between gap-4 border-y border-[var(--color-border)] py-4 text-sm">
            <span className="text-[var(--color-text-muted)]">{t('paymentReference')}</span>
            <span className="truncate font-mono text-xs">{ref}</span>
          </p>
        ) : null}
        {error ? <Alert tone="danger" className="mt-6">{error}</Alert> : null}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button type="button" size="lg" className="w-full" disabled={!ref || pending} onClick={() => void pay()}>
            {t('pay')}
          </Button>
          <Button type="button" size="lg" variant="secondary" className="w-full" disabled={!ref || pending} onClick={() => void fail()}>
            {t('fail')}
          </Button>
        </div>
      </div>
    </div>
  )
}
