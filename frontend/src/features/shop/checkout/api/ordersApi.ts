import { apiFetch } from '../../../../lib/api/client'
import type { ApiFetcher, CartLineRequest, CartValidateResponse } from '../../cart/api/cartApi'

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

export async function placeOrder(
  body: PlaceOrderRequest,
  idempotencyKey: string,
  fetcher: ApiFetcher = apiFetch,
): Promise<PlaceOrderResponse> {
  const res = await fetcher('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(body),
  })
  const data = (await res.json().catch(() => null)) as PlaceOrderResponse | null
  if (!data) throw Object.assign(new Error('order_failed'), { status: res.status })
  if (res.status === 401) {
    throw Object.assign(new Error('unauthorized'), { status: 401, code: 'Unauthorized' })
  }
  return data
}

export async function mockPay(providerRef: string, fetcher: ApiFetcher = apiFetch): Promise<OrderSummary> {
  const res = await fetcher('/api/payments/mock/pay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ providerRef }),
  })
  if (!res.ok) throw Object.assign(new Error('pay_failed'), { status: res.status })
  return res.json()
}

export async function mockFail(providerRef: string, fetcher: ApiFetcher = apiFetch): Promise<OrderSummary> {
  const res = await fetcher('/api/payments/mock/fail', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ providerRef }),
  })
  if (!res.ok) throw Object.assign(new Error('fail_failed'), { status: res.status })
  return res.json()
}
