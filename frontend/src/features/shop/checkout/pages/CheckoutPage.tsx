import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Input } from '../../../../components/ui/Input'
import { PhoneInput } from '../../../../components/ui/PhoneInput'
import { Spinner } from '../../../../components/ui/Spinner'
import { useAuth } from '../../../../lib/auth/AuthContext'
import { useCart } from '../../../../lib/cart/CartContext'
import { formatMKD } from '../../../../lib/formatMKD'
import { apiFetch } from '../../../../lib/api/client'
import { DEFAULT_DIAL_CODE, isLikelyE164, splitPhone } from '../../../../lib/phone/countryDialCodes'
import { priceCart, type CartPriceResponse } from '../../cart/api/cartApi'
import { placeOrder } from '../api/ordersApi'

type Settlement = { id: number; name: string }
type Address = {
  id: number
  firstName?: string | null
  lastName?: string | null
  phone?: string | null
  settlementId: number
  street?: string | null
  streetNumber?: string | null
  buildingNumber?: string | null
  blockEntrance?: string | null
  apartment?: string | null
  isDefault: boolean
}

type ProfileDto = {
  email?: string
  firstName?: string | null
  lastName?: string | null
  phone?: string | null
}

type PublicSettings = {
  allowStorePickup?: boolean
}

const DELIVERY = 2
const PICKUP = 1
const CARD = 1
const COD = 2

function pickText(...values: Array<string | null | undefined>): string {
  for (const v of values) {
    if (v != null && String(v).trim() !== '') return String(v).trim()
  }
  return ''
}

export function CheckoutPage() {
  const { t, i18n } = useTranslation(['checkout', 'common', 'auth'])
  const { user, bootstrapping, authFetch } = useAuth()
  const { items, clear, removeMany } = useCart()
  const navigate = useNavigate()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const fetcher = user ? authFetch : apiFetch

  const [gateDone, setGateDone] = useState(false)
  const [settlements, setSettlements] = useState<Settlement[]>([])
  const [allowStorePickup, setAllowStorePickup] = useState(true)
  const [summary, setSummary] = useState<CartPriceResponse | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [checkoutReady, setCheckoutReady] = useState(false)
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
  const [phoneDial, setPhoneDial] = useState(DEFAULT_DIAL_CODE)
  const [phoneNational, setPhoneNational] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [settlementId, setSettlementId] = useState(0)
  const [street, setStreet] = useState('')
  const [streetNumber, setStreetNumber] = useState('')
  const [buildingNumber, setBuildingNumber] = useState('')
  const [blockEntrance, setBlockEntrance] = useState('')
  const [apartment, setApartment] = useState('')

  useEffect(() => {
    void (async () => {
      const [settRes, settingsRes] = await Promise.all([
        apiFetch('/api/settlements'),
        apiFetch('/api/public-settings'),
      ])
      if (settRes.ok) setSettlements((await settRes.json()) as Settlement[])
      if (settingsRes.ok) {
        const s = (await settingsRes.json()) as PublicSettings
        const allowed = s.allowStorePickup !== false
        setAllowStorePickup(allowed)
        if (!allowed) setDeliveryMethod(DELIVERY)
      }
    })()
  }, [])

  // Auth gate + full order-only prefill from profile / default address (never writes profile).
  useEffect(() => {
    if (bootstrapping) return

    if (!user) {
      setEmail('')
      setPhoneDial(DEFAULT_DIAL_CODE)
      setPhoneNational('')
      setFirstName('')
      setLastName('')
      setSettlementId(0)
      setStreet('')
      setStreetNumber('')
      setBuildingNumber('')
      setBlockEntrance('')
      setApartment('')
      setGateDone(false)
      setCheckoutReady(true)
      return
    }

    let cancelled = false
    setCheckoutReady(false)
    setGateDone(true)

    void (async () => {
      try {
        const [profileRes, addrRes] = await Promise.all([
          authFetch('/api/profile'),
          authFetch('/api/addresses'),
        ])
        if (cancelled) return

        let nextEmail = user.email
        let nextFirst = pickText(user.firstName)
        let nextLast = pickText(user.lastName)
        let nextPhoneRaw = ''
        let nextSettlement = 0
        let nextStreet = ''
        let nextStreetNumber = ''
        let nextBuilding = ''
        let nextEntrance = ''
        let nextApartment = ''

        if (profileRes.ok) {
          const p = (await profileRes.json()) as ProfileDto
          nextEmail = pickText(p.email, nextEmail)
          nextFirst = pickText(p.firstName, nextFirst)
          nextLast = pickText(p.lastName, nextLast)
          nextPhoneRaw = pickText(p.phone, nextPhoneRaw)
        }

        if (addrRes.ok) {
          const addresses = (await addrRes.json()) as Address[]
          const def = addresses.find((a) => a.isDefault) ?? addresses[0]
          if (def) {
            nextFirst = pickText(def.firstName, nextFirst)
            nextLast = pickText(def.lastName, nextLast)
            nextPhoneRaw = pickText(def.phone, nextPhoneRaw)
            nextSettlement = def.settlementId || nextSettlement
            nextStreet = pickText(def.street, nextStreet)
            nextStreetNumber = pickText(def.streetNumber, nextStreetNumber)
            nextBuilding = pickText(def.buildingNumber, nextBuilding)
            nextEntrance = pickText(def.blockEntrance, nextEntrance)
            nextApartment = pickText(def.apartment, nextApartment)
          }
        }

        if (cancelled) return
        const split = splitPhone(nextPhoneRaw)
        setEmail(nextEmail)
        setFirstName(nextFirst)
        setLastName(nextLast)
        setPhoneDial(split.dial)
        setPhoneNational(split.national)
        setSettlementId(nextSettlement)
        setStreet(nextStreet)
        setStreetNumber(nextStreetNumber)
        setBuildingNumber(nextBuilding)
        setBlockEntrance(nextEntrance)
        setApartment(nextApartment)
      } finally {
        if (!cancelled) setCheckoutReady(true)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [user, bootstrapping, authFetch])

  useEffect(() => {
    if (!allowStorePickup && deliveryMethod === PICKUP) {
      setDeliveryMethod(DELIVERY)
    }
  }, [allowStorePickup, deliveryMethod])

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
            fetcher,
            deliveryMethod === DELIVERY ? settlementId : null,
          ),
        )
      } catch {
        setSummary(null)
      }
    })()
  }, [items, deliveryMethod, settlementId, fetcher])

  if (bootstrapping || !checkoutReady) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  if (items.length === 0) {
    return <Navigate to="/" replace />
  }

  if (!user && !gateDone) {
    return (
      <div className="animate-fade-up mx-auto grid max-w-4xl gap-8 md:grid-cols-2">
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold">{t('checkout:guestContinue')}</h1>
          <p className="text-sm text-[var(--color-text-muted)]">{t('checkout:guestHint')}</p>
          <Button type="button" className="w-full" onClick={() => setGateDone(true)}>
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
    if (!isLikelyE164(phoneDial, phoneNational)) {
      setError(t('checkout:errors.InvalidPhone'))
      setPending(false)
      return
    }
    const method = allowStorePickup ? deliveryMethod : DELIVERY
    try {
      const result = await placeOrder(
        {
          items: items.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
            displayedFinalUnitPrice: i.finalPrice,
          })),
          deliveryMethod: method,
          paymentMethod,
          termsAccepted: terms,
          guestEmail: user ? undefined : email,
          phone: phoneNational,
          phoneCountryPrefix: phoneDial,
          firstName,
          lastName,
          settlementId: method === DELIVERY ? settlementId : null,
          street: method === DELIVERY ? street : undefined,
          streetNumber: method === DELIVERY ? streetNumber : undefined,
          buildingNumber: method === DELIVERY ? buildingNumber : undefined,
          blockEntrance: method === DELIVERY ? blockEntrance : undefined,
          apartment: method === DELIVERY ? apartment : undefined,
          preferredLanguage: locale,
        },
        idemKey,
        fetcher,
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
    } catch (err) {
      const status = (err as { status?: number }).status
      setError(
        status === 401
          ? t('checkout:errors.Unauthorized', { defaultValue: t('checkout:errors.generic') })
          : t('checkout:errors.generic'),
      )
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
          {allowStorePickup ? (
            <label className="flex min-h-11 items-center gap-2">
              <input type="radio" checked={deliveryMethod === PICKUP} onChange={() => setDeliveryMethod(PICKUP)} />
              {t('checkout:pickup')}
            </label>
          ) : null}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          {user ? (
            <label className="block space-y-1 text-sm sm:col-span-2">
              <span>{t('auth:email')}</span>
              <Input type="email" value={email || user.email} readOnly disabled autoComplete="email" />
              <span className="text-xs text-[var(--color-text-muted)]">{t('checkout:accountEmailHint')}</span>
            </label>
          ) : (
            <label className="block space-y-1 text-sm sm:col-span-2">
              <span>{t('auth:email')} *</span>
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </label>
          )}
          <div className="space-y-1 text-sm sm:col-span-2">
            <span>{t('auth:phone')} *</span>
            <PhoneInput
              dial={phoneDial}
              national={phoneNational}
              onDialChange={setPhoneDial}
              onNationalChange={setPhoneNational}
              required
            />
          </div>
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
              <label className="block space-y-1 text-sm">
                <span>{t('checkout:buildingNumber')}</span>
                <Input value={buildingNumber} onChange={(e) => setBuildingNumber(e.target.value)} />
              </label>
              <label className="block space-y-1 text-sm">
                <span>{t('checkout:blockEntrance')}</span>
                <Input value={blockEntrance} onChange={(e) => setBlockEntrance(e.target.value)} />
              </label>
              <label className="block space-y-1 text-sm sm:col-span-2">
                <span>{t('checkout:apartment')}</span>
                <Input value={apartment} onChange={(e) => setApartment(e.target.value)} />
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
            {summary.discountTotal > 0 ? (
              <div className="flex justify-between text-[var(--color-text-muted)]">
                <dt>{t('checkout:discount')}</dt>
                <dd className="tabular-nums">−{formatMKD(summary.discountTotal, locale)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt>{t('checkout:deliveryFee')}</dt>
              <dd className="tabular-nums">{formatMKD(summary.deliveryFee, locale)}</dd>
            </div>
            <div className="flex justify-between border-t border-[var(--color-border)] pt-2 font-semibold">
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
