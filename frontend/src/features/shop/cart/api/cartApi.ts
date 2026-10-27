import { apiFetch } from '../../../../lib/api/client'

export type ApiFetcher = (input: string, init?: RequestInit) => Promise<Response>

export type CartLineRequest = {
  variantId: number
  quantity: number
  displayedFinalUnitPrice?: number | null
}

export type PriceDto = {
  originalPrice: number
  finalPrice: number
  discountAmount: number
  discountPercent: number | null
  hasPromotion: boolean
  promotionId: number | null
}

export type CartLineResponse = {
  variantId: number
  quantity: number
  articleName: string
  articleSlug: string
  imageUrl?: string | null
  fabricMaterialName?: string | null
  fabricName?: string | null
  colorName?: string | null
  dimensions?: string | null
  unitPrice: PriceDto
  lineTotal: number
  stockState: string
  stockLeft: number | null
}

export type CartPriceResponse = {
  lines: CartLineResponse[]
  subtotal: number
  discountTotal: number
  deliveryFee: number
  total: number
  vatRatePercent: number
  vatAmount: number
  minimumOrderAmount: number
  meetsMinimumOrder: boolean
}

export type RemovedCartItem = {
  variantId: number
  articleName: string
  reasonCode: string
}

export type CartValidateResponse = {
  ok: boolean
  removedItems: RemovedCartItem[]
  cart: CartPriceResponse | null
  errorCode: string | null
}

/** Pickup — cart drawer prices as subtotal only (delivery fee 0). Pass Delivery only from checkout. */
export const CART_SUBTOTAL_DELIVERY_METHOD = 1

export async function priceCart(
  items: CartLineRequest[],
  deliveryMethod = CART_SUBTOTAL_DELIVERY_METHOD,
  fetcher: ApiFetcher = apiFetch,
  settlementId?: number | null,
): Promise<CartPriceResponse> {
  const res = await fetcher('/api/cart/price', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items,
      deliveryMethod,
      settlementId: settlementId && settlementId > 0 ? settlementId : null,
    }),
  })
  if (!res.ok) throw Object.assign(new Error('cart_price_failed'), { status: res.status })
  return res.json()
}

export async function validateCart(
  items: CartLineRequest[],
  deliveryMethod = CART_SUBTOTAL_DELIVERY_METHOD,
  fetcher: ApiFetcher = apiFetch,
  settlementId?: number | null,
): Promise<CartValidateResponse> {
  const res = await fetcher('/api/cart/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items,
      deliveryMethod,
      settlementId: settlementId && settlementId > 0 ? settlementId : null,
    }),
  })
  if (!res.ok) throw Object.assign(new Error('cart_validate_failed'), { status: res.status })
  return res.json()
}
