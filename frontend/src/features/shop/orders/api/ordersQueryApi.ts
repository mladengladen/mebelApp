import { apiFetch } from '../../../../lib/api/client'
import type { ApiFetcher } from '../../cart/api/cartApi'

export type OrderItemSummary = {
  variantId: number
  articleName: string
  sku: string
  quantity: number
  finalUnitPrice: number
  lineTotal: number
  /** Formatted width x height x depth, e.g. "200 x 90 x 80 cm". */
  dimensions?: string | null
  color?: string | null
  fabric?: string | null
  material?: string | null
}

export type OrderHistoryEntry = {
  id: number
  oldStatus: number | null
  newStatus: number
  note?: string | null
  createdAt: string
}

export type OrderListItem = {
  id: number
  orderNumber: string
  trackingToken: string
  status: number
  paymentStatus: number
  paymentMethod: number
  deliveryMethod: number
  total: number
  currency: string
  createdAt: string
  canCancel: boolean
  cancelDeadlineUtc?: string | null
  itemCount: number
}

export type OrderDetail = {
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
  createdAt: string
  canCancel: boolean
  cancelDeadlineUtc?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
  shipFirstName?: string | null
  shipLastName?: string | null
  shipSettlement?: string | null
  shipStreet?: string | null
  shipStreetNumber?: string | null
  shipBuildingNumber?: string | null
  shipBlockEntrance?: string | null
  shipApartment?: string | null
  items: OrderItemSummary[]
  history: OrderHistoryEntry[]
}

async function readError(res: Response): Promise<{ code?: string; status: number }> {
  const body = await res.json().catch(() => ({}))
  return { code: (body as { code?: string }).code, status: res.status }
}

export async function listMyOrders(fetcher: ApiFetcher = apiFetch): Promise<OrderListItem[]> {
  const res = await fetcher('/api/orders')
  if (!res.ok) throw Object.assign(new Error('orders_list_failed'), await readError(res))
  return res.json()
}

export async function getMyOrder(id: number, fetcher: ApiFetcher = apiFetch): Promise<OrderDetail> {
  const res = await fetcher(`/api/orders/${id}`)
  if (res.status === 404) throw Object.assign(new Error('not_found'), { status: 404, code: 'OrderNotFound' })
  if (!res.ok) throw Object.assign(new Error('order_get_failed'), await readError(res))
  return res.json()
}

export async function cancelMyOrder(id: number, fetcher: ApiFetcher = apiFetch): Promise<OrderDetail> {
  const res = await fetcher(`/api/orders/${id}/cancel`, { method: 'POST' })
  if (!res.ok) throw Object.assign(new Error('order_cancel_failed'), await readError(res))
  return res.json()
}

export async function getOrderByTracking(token: string, fetcher: ApiFetcher = apiFetch): Promise<OrderDetail> {
  const res = await fetcher(`/api/orders/track/${token}`)
  if (res.status === 404) throw Object.assign(new Error('not_found'), { status: 404, code: 'OrderNotFound' })
  if (!res.ok) throw Object.assign(new Error('track_failed'), await readError(res))
  return res.json()
}

export async function cancelOrderByTracking(token: string, fetcher: ApiFetcher = apiFetch): Promise<OrderDetail> {
  const res = await fetcher(`/api/orders/track/${token}/cancel`, { method: 'POST' })
  if (!res.ok) throw Object.assign(new Error('track_cancel_failed'), await readError(res))
  return res.json()
}
