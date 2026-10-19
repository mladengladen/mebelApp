import { apiFetch } from '../../../../lib/api/client'
import type { CartLineRequest, CartValidateResponse } from '../../cart/api/cartApi'

export type PlaceOrderRequest = {
  items: CartLineRequest[]
  deliveryMethod: number
  paymentMethod: number
  termsAccepted: boolean
  guestEmail?: string
  phone: string
  phoneCountryPrefix?: string
  firstName: string
  lastName: string
  settlementId?: number | null
  street?: string
  streetNumber?: string
  buildingNumber?: string
  blockEntrance?: string
  apartment?: string
  additionalPhone?: string
  note?: string
  preferredLanguage?: string
}

export type OrderSummary = {
  id: number
  orderNumber: string
  trackingToken: string
  status: number
  paymentStatus: number
  paymentMethod: number
  deliveryMethod: number
  subtotal: number
  discountTotal: number
  deliveryFee: number
  total: number
  vatRatePercent: number
  vatAmount: number
  currency: string
  items: {
    variantId: number
    articleName: string
    sku: string
    quantity: number
    finalUnitPrice: number
    lineTotal: number
  }[]
}

export type PlaceOrderResponse = {
  ok: boolean
  order: OrderSummary | null
  paymentRedirectUrl: string | null
  validation: CartValidateResponse | null
  errorCode: string | null
}

export async function placeOrder(body: PlaceOrderRequest, idempotencyKey: string): Promise<PlaceOrderResponse> {
  const res = await apiFetch('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(body),
  })
  const data = (await res.json().catch(() => null)) as PlaceOrderResponse | null
  if (!data) throw Object.assign(new Error('order_failed'), { status: res.status })
  return data
}

export async function mockPay(providerRef: string): Promise<OrderSummary> {
  const res = await apiFetch('/api/payments/mock/pay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ providerRef }),
  })
  if (!res.ok) throw new Error('pay_failed')
  return res.json()
}

export async function mockFail(providerRef: string): Promise<OrderSummary> {
  const res = await apiFetch('/api/payments/mock/fail', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ providerRef }),
  })
  if (!res.ok) throw new Error('fail_failed')
  return res.json()
}
