import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../../../../components/seo/Seo'
import { Alert } from '../../../../components/ui/Alert'
import { Button } from '../../../../components/ui/Button'
import { Checkbox } from '../../../../components/ui/Checkbox'
import { Icon } from '../../../../components/ui/Icon'
import { Spinner } from '../../../../components/ui/Spinner'
import { useAuth } from '../../../../lib/auth/AuthContext'
import { useCart } from '../../../../lib/cart/CartContext'
import { formatMKD } from '../../../../lib/formatMKD'
import { apiFetch } from '../../../../lib/api/client'
import { DEFAULT_DIAL_CODE, isLikelyE164, splitPhone } from '../../../../lib/phone/countryDialCodes'
import { priceCart, type CartPriceResponse } from '../../cart/api/cartApi'
import { placeOrder } from '../api/ordersApi'
import { COD, DELIVERY, PICKUP } from '../constants/checkoutMethods'
import { CheckoutGate } from '../components/CheckoutGate'
import { CheckoutSection } from '../components/CheckoutSection'
import { DeliveryMethodPicker } from '../components/DeliveryMethodPicker'
import { ContactFields } from '../components/ContactFields'
import { AddressFields } from '../components/AddressFields'
import { PaymentMethodPicker } from '../components/PaymentMethodPicker'
import { OrderSummary } from '../components/OrderSummary'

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
  // Set right before the cart is cleared after a COD order. React Router applies the
  // navigation to the confirmation page as a transition, so this page renders once more
  // with an empty cart and must not redirect home in that render.
  const [orderPlaced, setOrderPlaced] = useState(false)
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
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  if (items.length === 0) {
    if (orderPlaced) {
      return (
        <div className="flex justify-center py-24">
          <Spinner />
        </div>
      )
    }
    return <Navigate to="/" replace />
  }

  if (!user && !gateDone) {
    return (
      <>
        <Seo title={`${t('checkout:title')} — Mebel`} />
        <CheckoutGate onGuest={() => setGateDone(true)} />
      </>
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
      setOrderPlaced(true)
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
    <div className="space-y-10">
      <Seo title={`${t('checkout:title')} — Mebel`} />
      <div className="space-y-4">
        <p className="eyebrow text-[var(--color-text-muted)]">{t('checkout:secureCheckout')}</p>
        <h1 className="display-heading text-[length:var(--text-4xl)]">{t('checkout:title')}</h1>
      </div>

      <details className="group rounded-[var(--radius-sm)] bg-[var(--color-surface)] lg:hidden">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2 text-sm">
            {t('checkout:showSummary')}
            <Icon name="chevronDown" size={16} className="transition-transform group-open:rotate-180" />
          </span>
          <span className="font-display text-xl font-medium lining-nums tabular-nums">
            {summary ? formatMKD(summary.total, locale) : '—'}
          </span>
        </summary>
        <div className="border-t border-[var(--color-border)] px-5 py-6">
          <OrderSummary summary={summary} />
        </div>
      </details>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_28rem] xl:gap-20">
        <form className="space-y-10" onSubmit={(e) => void onSubmit(e)}>
          <CheckoutSection step={1} title={t('checkout:deliveryMethod')}>
            <DeliveryMethodPicker value={deliveryMethod} allowStorePickup={allowStorePickup} onChange={setDeliveryMethod} />
          </CheckoutSection>

          <CheckoutSection step={2} title={t('checkout:contactDetails')}>
            <ContactFields
              accountEmail={user ? user.email : null}
              email={email}
              setEmail={setEmail}
              phoneDial={phoneDial}
              setPhoneDial={setPhoneDial}
              phoneNational={phoneNational}
              setPhoneNational={setPhoneNational}
              firstName={firstName}
              setFirstName={setFirstName}
              lastName={lastName}
              setLastName={setLastName}
            />
          </CheckoutSection>

          {deliveryMethod === DELIVERY ? (
            <CheckoutSection step={3} title={t('checkout:addressDetails')}>
              <AddressFields
                settlements={settlements}
                settlementId={settlementId}
                setSettlementId={setSettlementId}
                street={street}
                setStreet={setStreet}
                streetNumber={streetNumber}
                setStreetNumber={setStreetNumber}
                buildingNumber={buildingNumber}
                setBuildingNumber={setBuildingNumber}
                blockEntrance={blockEntrance}
                setBlockEntrance={setBlockEntrance}
                apartment={apartment}
                setApartment={setApartment}
              />
            </CheckoutSection>
          ) : null}

          <CheckoutSection step={deliveryMethod === DELIVERY ? 4 : 3} title={t('checkout:paymentMethod')}>
            <PaymentMethodPicker value={paymentMethod} onChange={setPaymentMethod} />
          </CheckoutSection>

          <div className="space-y-6 border-t border-[var(--color-border)] pt-8">
            <Checkbox
              checked={terms}
              onChange={(e) => setTerms(e.target.checked)}
              required
              label={
                <span className="leading-relaxed">
                  {t('checkout:termsAgree')}{' '}
                  <Link to="/legal/terms" className="underline underline-offset-4">
                    {t('common:terms')}
                  </Link>{' '}
                  /{' '}
                  <Link to="/legal/returns" className="underline underline-offset-4">
                    {t('common:returns')}
                  </Link>
                </span>
              }
            />

            {error ? <Alert tone="danger">{error}</Alert> : null}

            <Button type="submit" size="lg" className="w-full" disabled={!terms || pending}>
              {pending ? t('common:loading') : t('checkout:placeOrder')}
              {!pending && summary ? <span className="font-normal tracking-normal opacity-80">· {formatMKD(summary.total, locale)}</span> : null}
            </Button>
            <p className="flex items-center justify-center gap-2 text-xs text-[var(--color-text-muted)]">
              <Icon name="lock" size={14} />
              {t('checkout:privacyNote')}
            </p>
          </div>
        </form>

        <aside className="hidden lg:block" aria-label={t('checkout:summary')}>
          <div className="sticky top-[calc(var(--header-h)+2rem)] rounded-[var(--radius-sm)] bg-[var(--color-surface)] p-8">
            <h2 className="mb-6 text-[1.75rem] leading-tight">{t('checkout:summary')}</h2>
            <OrderSummary summary={summary} />
          </div>
        </aside>
      </div>
    </div>
  )
}
