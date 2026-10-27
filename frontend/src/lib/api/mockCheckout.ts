// Mock-mode stand-in for the cart pricing, order, and mock payment endpoints so the whole
// guest checkout can be demoed without the API. Only used when VITE_USE_MOCK=true; the real
// prices, delivery fee and order rules always come from the server.
import type { PriceDto } from '../../components/price/Price'
import { MOCK_SETTLEMENTS, json, nextId, ownerOf, readState, writeState, type MockOrder } from './mockStore'

export type MockVariant = {
  variantId: number
  articleName: string
  articleSlug: string
  imageUrl: string | null
  price: PriceDto
  stockState: string
  stockLeft: number | null
  fabricMaterialName?: string | null
  fabricName?: string | null
  colorName?: string | null
  dimensions?: string | null
}

type Line = { variantId: number; quantity: number }

const MOCK_DELIVERY_FEE = 250
const MOCK_FREE_DELIVERY_FROM = 5000
const DELIVERY = 2

function price(lines: Line[], deliveryMethod: number, find: (id: number) => MockVariant | null) {
  const priced = lines
    .map((l) => ({ line: l, v: find(l.variantId) }))
    .filter((x): x is { line: Line; v: MockVariant } => x.v != null)
    .map(({ line, v }) => ({
      variantId: v.variantId,
      quantity: line.quantity,
      articleName: v.articleName,
      articleSlug: v.articleSlug,
      imageUrl: v.imageUrl,
      fabricMaterialName: v.fabricMaterialName ?? null,
      fabricName: v.fabricName ?? null,
      colorName: v.colorName ?? null,
      dimensions: v.dimensions ?? null,
      unitPrice: v.price,
      lineTotal: v.price.finalPrice * line.quantity,
      stockState: v.stockState,
      stockLeft: v.stockLeft,
    }))
  const subtotal = priced.reduce((sum, l) => sum + l.lineTotal, 0)
  const discountTotal = priced.reduce((sum, l) => sum + (l.unitPrice.originalPrice - l.unitPrice.finalPrice) * l.quantity, 0)
  const deliveryFee = deliveryMethod === DELIVERY && subtotal < MOCK_FREE_DELIVERY_FROM ? MOCK_DELIVERY_FEE : 0
  return {
    lines: priced,
    subtotal,
    discountTotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    vatRatePercent: 0,
    vatAmount: 0,
    minimumOrderAmount: 0,
    meetsMinimumOrder: true,
  }
}

function placeOrder(payload: Record<string, unknown>, cart: ReturnType<typeof price>, init: RequestInit): MockOrder {
  const state = readState()
  const owner = ownerOf(init)
  const today = new Date().toISOString().slice(0, 10)
  const todayCount = state.orders.filter((o) => o.orderNumber.startsWith(today)).length
  const id = nextId(state)
  const delivery = Number(payload.deliveryMethod) === DELIVERY
  const text = (key: string) => (typeof payload[key] === 'string' && payload[key] ? String(payload[key]) : null)
  const now = new Date().toISOString()
  const order: MockOrder = {
    id,
    owner,
    orderNumber: `${today}-${todayCount + 1}`,
    trackingToken: `mock-${id}`,
    status: 1,
    paymentStatus: 1,
    paymentMethod: Number(payload.paymentMethod ?? 2),
    deliveryMethod: Number(payload.deliveryMethod ?? DELIVERY),
    subtotal: cart.subtotal,
    discountTotal: cart.discountTotal,
    deliveryFee: cart.deliveryFee,
    total: cart.total,
    vatRatePercent: 0,
    vatAmount: 0,
    currency: 'MKD',
    createdAt: now,
    contactEmail: text('guestEmail') ?? state.user?.email ?? null,
    contactPhone: `${text('phoneCountryPrefix') ?? ''}${(text('phone') ?? '').replace(/\D/g, '')}` || null,
    shipFirstName: text('firstName'),
    shipLastName: text('lastName'),
    shipSettlement: delivery ? (MOCK_SETTLEMENTS.find((s) => s.id === Number(payload.settlementId))?.name ?? null) : null,
    shipStreet: delivery ? text('street') : null,
    shipStreetNumber: delivery ? text('streetNumber') : null,
    shipBuildingNumber: delivery ? text('buildingNumber') : null,
    shipBlockEntrance: delivery ? text('blockEntrance') : null,
    shipApartment: delivery ? text('apartment') : null,
    items: cart.lines.map((l) => ({
      variantId: l.variantId,
      articleName: l.articleName,
      sku: '',
      quantity: l.quantity,
      finalUnitPrice: l.unitPrice.finalPrice,
      lineTotal: l.lineTotal,
      fabricName: l.fabricName,
      material: l.fabricMaterialName,
      fabric: l.fabricName,
      color: l.colorName,
      dimensions: l.dimensions,
    })),
    history: [{ id: id * 10, oldStatus: null, newStatus: 1, note: null, createdAt: now }],
  }
  state.orders.push(order)
  writeState(state)
  return order
}

function settlePayment(ref: string, paid: boolean): Response {
  const state = readState()
  const order = state.orders.find((o) => `MOCK-${o.id}` === ref)
  if (!order) return json({ code: 'NotFound' }, 404)
  order.paymentStatus = paid ? 2 : 3
  if (!paid) {
    order.history.push({ id: Date.now(), oldStatus: order.status, newStatus: 4, note: null, createdAt: new Date().toISOString() })
    order.status = 4
  }
  writeState(state)
  return json(order)
}

export function tryMockCheckout(
  path: string,
  method: string,
  init: RequestInit,
  find: (variantId: number) => MockVariant | null,
): Response | null {
  const payload = typeof init.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {}
  const items = (payload.items as Line[] | undefined) ?? []
  const deliveryMethod = Number(payload.deliveryMethod ?? 1)

  if (method === 'GET' && path === '/api/settlements') return json(MOCK_SETTLEMENTS)
  if (method !== 'POST') return null

  if (path === '/api/cart/price') return json(price(items, deliveryMethod, find))
  if (path === '/api/cart/validate') {
    return json({ ok: true, removedItems: [], cart: price(items, deliveryMethod, find), errorCode: null })
  }
  if (path === '/api/orders') {
    const order = placeOrder(payload, price(items, deliveryMethod, find), init)
    return json({
      ok: true,
      order,
      paymentRedirectUrl: order.paymentMethod === 1 ? `/payments/mock?ref=MOCK-${order.id}` : null,
      validation: null,
      errorCode: null,
    })
  }
  if (path === '/api/payments/mock/pay' || path === '/api/payments/mock/fail') {
    return settlePayment(String(payload.providerRef ?? ''), path.endsWith('/pay'))
  }
  return null
}
