import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Input } from '../../../../components/ui/Input'
import { Spinner } from '../../../../components/ui/Spinner'
import { useAuth } from '../../../../lib/auth/AuthContext'
import { useCart } from '../../../../lib/cart/CartContext'
import { formatMKD } from '../../../../lib/formatMKD'
import { apiFetch } from '../../../../lib/api/client'
import { priceCart, type CartPriceResponse } from '../../cart/api/cartApi'
import { placeOrder } from '../api/ordersApi'

type Settlement = { id: number; name: string }

const DELIVERY = 2
const PICKUP = 1
const CARD = 1
const COD = 2

export function CheckoutPage() {
  const { t, i18n } = useTranslation(['checkout', 'common', 'auth'])
  const { user, bootstrapping } = useAuth()
  const { items, clear, removeMany } = useCart()
  const navigate = useNavigate()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'

  const [gateDone, setGateDone] = useState(Boolean(user))
  const [asGuest, setAsGuest] = useState(false)
  const [settlements, setSettlements] = useState<Settlement[]>([])
  const [summary, setSummary] = useState<CartPriceResponse | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const idemKey = useMemo(() => {
    const existing = sessionStorage.getItem('mebel_checkout_idem')
    if (existing) return existing
    const key = crypto.randomUUID()
    sessionStorage.setItem('mebel_checkout_idem', key)
    return key
  }, [])

  const [deliveryMethod, setDeliveryMethod] = useState(DELIVERY)
  const [paymentMethod, setPaymentMethod] = useState(COD)
  const [terms, setTerms] = useState(false)
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [firstName, setFirstName] = useState(user?.firstName ?? '')
  const [lastName, setLastName] = useState(user?.lastName ?? '')
  const [settlementId, setSettlementId] = useState(0)
  const [street, setStreet] = useState('')
  const [streetNumber, setStreetNumber] = useState('')

  useEffect(() => {
    if (user) {
      setGateDone(true)
      setFirstName(user.firstName)
      setLastName(user.lastName)
    }
  }, [user])

  useEffect(() => {
    void (async () => {
      const res = await apiFetch('/api/settlements')
      if (res.ok) {
        const list = (await res.json()) as Settlement[]
        setSettlements(list)
        if (list[0]) setSettlementId(list[0].id)
      }
    })()
  }, [])

  useEffect(() => {
    if (items.length === 0) return
    void (async () => {
      try {
        setSummary(
          await priceCart(
            items.map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
              displayedFinalUnitPrice: i.finalPrice,
            })),
            deliveryMethod,
          ),
        )
      } catch {
        setSummary(null)
      }
    })()
  }, [items, deliveryMethod])

  if (bootstrapping) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  if (items.length === 0) {
    return <Navigate to="/" replace />
  }

  if (!gateDone && !user) {
    return (
      <div className="animate-fade-up mx-auto grid max-w-4xl gap-8 md:grid-cols-2">
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold">{t('checkout:guestContinue')}</h1>
          <p className="text-sm text-[var(--color-text-muted)]">{t('checkout:guestHint')}</p>
          <Button
            type="button"
            className="w-full"
            onClick={() => {
              setAsGuest(true)
              setGateDone(true)
            }}
          >
            {t('checkout:continueAsGuest')}
          </Button>
        </div>
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-6">
          <h2 className="text-xl font-semibold">{t('auth:loginTitle')}</h2>
          <p className="text-sm text-[var(--color-text-muted)]">{t('checkout:loginHint')}</p>
          <Link to="/login" state={{ from: '/checkout' }} className="inline-flex min-h-11 items-center text-[var(--color-accent)]">
            {t('auth:loginSubmit')}
          </Link>
          <div>
            <Link to="/register" className="text-sm">
              {t('auth:goRegister')}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)
    try {
      const result = await placeOrder(
        {
          items: items.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
            displayedFinalUnitPrice: i.finalPrice,
          })),
          deliveryMethod,
          paymentMethod,
          termsAccepted: terms,
          guestEmail: user ? undefined : email,
          phone,
          phoneCountryPrefix: '+389',
          firstName,
          lastName,
          settlementId: deliveryMethod === DELIVERY ? settlementId : null,
          street: deliveryMethod === DELIVERY ? street : undefined,
          streetNumber: deliveryMethod === DELIVERY ? streetNumber : undefined,
          preferredLanguage: locale,
        },
        idemKey,
      )

      if (!result.ok && result.validation?.removedItems?.length) {
        removeMany(result.validation.removedItems.map((r) => r.variantId))
        setError(t('checkout:removedTitle'))
        sessionStorage.removeItem('mebel_checkout_idem')
        return
      }
      if (!result.ok) {
        setError(
          t(`checkout:errors.${result.errorCode ?? 'generic'}`, {
            defaultValue: t('checkout:errors.generic'),
          }),
        )
        sessionStorage.removeItem('mebel_checkout_idem')
        return
      }

      sessionStorage.removeItem('mebel_checkout_idem')
      if (result.paymentRedirectUrl) {
        try {
          const url = new URL(result.paymentRedirectUrl, window.location.origin)
          navigate(`${url.pathname}${url.search}`)
        } catch {
          navigate(`/payments/mock?orderId=${result.order?.id ?? ''}`)
        }
        return
      }
      clear()
      navigate(`/checkout/confirmation?order=${encodeURIComponent(result.order?.orderNumber ?? '')}`)
    } catch {
      setError(t('checkout:errors.generic'))
      sessionStorage.removeItem('mebel_checkout_idem')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="animate-fade-up mx-auto grid max-w-5xl gap-10 lg:grid-cols-[1fr_20rem]">
      <form className="space-y-8" onSubmit={(e) => void onSubmit(e)}>
        <h1 className="text-2xl font-semibold">{t('checkout:title')}</h1>

        <fieldset className="space-y-3">
          <legend className="font-medium">{t('checkout:deliveryMethod')}</legend>
          <label className="flex min-h-11 items-center gap-2">
            <input type="radio" checked={deliveryMethod === DELIVERY} onChange={() => setDeliveryMethod(DELIVERY)} />
            {t('checkout:delivery')}
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input type="radio" checked={deliveryMethod === PICKUP} onChange={() => setDeliveryMethod(PICKUP)} />
            {t('checkout:pickup')}
          </label>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          {(asGuest || !user) && (
            <label className="block space-y-1 text-sm sm:col-span-2">
              <span>{t('auth:email')} *</span>
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </label>
          )}
          <label className="block space-y-1 text-sm sm:col-span-2">
            <span>{t('auth:phone')} *</span>
            <div className="flex gap-2">
              <span className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 text-sm">
                +389
              </span>
              <Input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                inputMode="tel"
                autoComplete="tel-national"
                className="flex-1"
              />
            </div>
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('auth:firstName')} *</span>
            <Input required value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" />
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('auth:lastName')} *</span>
            <Input required value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" />
          </label>
          {deliveryMethod === DELIVERY ? (
            <>
              <label className="block space-y-1 text-sm sm:col-span-2">
                <span>{t('auth:settlement')} *</span>
                <select
                  className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base"
                  required
                  value={settlementId}
                  onChange={(e) => setSettlementId(Number(e.target.value))}
                >
                  <option value={0}>{t('checkout:selectSettlement')}</option>
                  {settlements.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1 text-sm">
                <span>{t('auth:street')}</span>
                <Input value={street} onChange={(e) => setStreet(e.target.value)} autoComplete="address-line1" />
              </label>
              <label className="block space-y-1 text-sm">
                <span>{t('auth:streetNumber')}</span>
                <Input value={streetNumber} onChange={(e) => setStreetNumber(e.target.value)} />
              </label>
            </>
          ) : null}
        </div>

        <fieldset className="space-y-3">
          <legend className="font-medium">{t('checkout:paymentMethod')}</legend>
          <label className="flex min-h-11 items-center gap-2">
            <input type="radio" checked={paymentMethod === COD} onChange={() => setPaymentMethod(COD)} />
            {t('checkout:cod')}
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input type="radio" checked={paymentMethod === CARD} onChange={() => setPaymentMethod(CARD)} />
            {t('checkout:card')}
          </label>
        </fieldset>

        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-1 min-h-5 min-w-5"
            checked={terms}
            onChange={(e) => setTerms(e.target.checked)}
            required
          />
          <span>
            {t('checkout:termsAgree')}{' '}
            <Link to="/legal/terms" className="underline">
              {t('common:terms')}
            </Link>{' '}
            /{' '}
            <Link to="/legal/returns" className="underline">
              {t('common:returns')}
            </Link>
          </span>
        </label>

        {error ? (
          <p className="text-sm text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        ) : null}

        <Button type="submit" className="w-full" disabled={!terms || pending}>
          {pending ? t('common:loading') : t('checkout:placeOrder')}
        </Button>
      </form>

      <aside className="h-fit space-y-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4 lg:sticky lg:top-24">
        <h2 className="font-semibold">{t('checkout:summary')}</h2>
        {summary ? (
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt>{t('checkout:subtotal')}</dt>
              <dd className="tabular-nums">{formatMKD(summary.subtotal, locale)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{t('checkout:deliveryFee')}</dt>
              <dd className="tabular-nums">{formatMKD(summary.deliveryFee, locale)}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>{t('common:total')}</dt>
              <dd className="tabular-nums">{formatMKD(summary.total, locale)}</dd>
            </div>
          </dl>
        ) : (
          <Spinner />
        )}
      </aside>
    </div>
  )
}
