import type { ApiFetcher } from '../../shop/cart/api/cartApi'

export type AdminOrderListItem = {
  id: number
  orderNumber: string
  status: number
  paymentStatus: number
  paymentMethod: number
  deliveryMethod: number
  total: number
  currency: string
  createdAt: string
  customerLabel?: string | null
  contactEmail?: string | null
  itemCount: number
}

export type AdminOrderListResponse = {
  items: AdminOrderListItem[]
  page: number
  pageSize: number
  totalCount: number
  /** Chip counts: same filters except status. */
  allCount: number
  inProcessCount: number
  processedCount: number
  completedCount: number
  canceledCount: number
}

export type AdminOrderDetail = {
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
  contactEmail?: string | null
  contactPhone?: string | null
  customerLabel?: string | null
  userId?: number | null
  shipFirstName?: string | null
  shipLastName?: string | null
  shipSettlement?: string | null
  shipStreet?: string | null
  shipStreetNumber?: string | null
  shipBuildingNumber?: string | null
  shipBlockEntrance?: string | null
  shipApartment?: string | null
  items: {
    variantId: number
    articleName: string
    sku: string
    quantity: number
    finalUnitPrice: number
    lineTotal: number
    dimensions?: string | null
    color?: string | null
    fabric?: string | null
    material?: string | null
    imageUrl?: string | null
    colorHex?: string | null
  }[]
  history: {
    id: number
    oldStatus: number | null
    newStatus: number
    note?: string | null
    createdAt: string
  }[]
  allowedNextStatuses: number[]
}

export type AdminOrderListFilters = {
  status?: number | ''
  paymentStatus?: number | ''
  deliveryMethod?: number | ''
  fromDate?: string
  toDate?: string
  customer?: string
  page?: number
  pageSize?: number
}

async function readError(res: Response) {
  const body = await res.json().catch(() => ({}))
  return { status: res.status, code: (body as { code?: string }).code }
}

export async function listAdminOrders(
  filters: AdminOrderListFilters,
  fetcher: ApiFetcher,
): Promise<AdminOrderListResponse> {
  const params = new URLSearchParams()
  if (filters.status) params.set('status', String(filters.status))
  if (filters.paymentStatus) params.set('paymentStatus', String(filters.paymentStatus))
  if (filters.deliveryMethod) params.set('deliveryMethod', String(filters.deliveryMethod))
  if (filters.fromDate) params.set('fromDate', filters.fromDate)
  if (filters.toDate) params.set('toDate', filters.toDate)
  if (filters.customer?.trim()) params.set('customer', filters.customer.trim())
  params.set('page', String(filters.page ?? 1))
  params.set('pageSize', String(filters.pageSize ?? 10))
  const res = await fetcher(`/api/admin/Orders?${params}`)
  if (!res.ok) throw Object.assign(new Error('admin_orders_list_failed'), await readError(res))
  const data = (await res.json()) as AdminOrderListResponse
  return {
    ...data,
    allCount: data.allCount ?? data.totalCount,
    inProcessCount: data.inProcessCount ?? 0,
    processedCount: data.processedCount ?? 0,
    completedCount: data.completedCount ?? 0,
    canceledCount: data.canceledCount ?? 0,
  }
}

export async function getAdminOrder(id: number, fetcher: ApiFetcher): Promise<AdminOrderDetail> {
  const res = await fetcher(`/api/admin/Orders/${id}`)
  if (res.status === 404) throw Object.assign(new Error('not_found'), { status: 404, code: 'OrderNotFound' })
  if (!res.ok) throw Object.assign(new Error('admin_order_get_failed'), await readError(res))
  return res.json()
}

export async function changeAdminOrderStatus(
  id: number,
  newStatus: number,
  note: string | undefined,
  fetcher: ApiFetcher,
): Promise<AdminOrderDetail> {
  const res = await fetcher(`/api/admin/Orders/${id}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ newStatus, note: note || null }),
  })
  if (!res.ok) throw Object.assign(new Error('admin_status_failed'), await readError(res))
  return res.json()
}
