import type { ApiFetcher } from '../../shop/cart/api/cartApi'

async function readError(res: Response) {
  const err = await res.json().catch(() => ({}))
  throw Object.assign(new Error('admin_return_error'), {
    status: res.status,
    code: (err as { code?: string }).code,
  })
}

export type AdminReturnListItem = {
  id: number
  orderNumber: string
  customerEmail: string
  articleName: string
  quantity: number
  status: number
  createdAt: string
}

export type AdminReturnListResponse = {
  items: AdminReturnListItem[]
  totalCount: number
  page: number
  pageSize: number
  allCount: number
  pendingCount: number
  approvedCount: number
  rejectedCount: number
  completedCount: number
}

export type AdminReturnDetail = {
  id: number
  orderId: number
  orderNumber: string
  orderItemId: number
  articleName: string
  sku: string | null
  quantity: number
  reason: string
  imgUrl: string | null
  status: number
  adminNote: string | null
  createdAt: string
  resolvedAt: string | null
  userId: number
  customerEmail: string
  customerName: string | null
}

export async function listAdminReturns(
  filters: {
    status?: string
    fromDate?: string
    toDate?: string
    customer?: string
    page?: number
    pageSize?: number
  },
  fetcher: ApiFetcher,
): Promise<AdminReturnListResponse> {
  const q = new URLSearchParams()
  if (filters.status) q.set('status', filters.status)
  if (filters.fromDate) q.set('fromDate', filters.fromDate)
  if (filters.toDate) q.set('toDate', filters.toDate)
  if (filters.customer) q.set('customer', filters.customer)
  if (filters.page) q.set('page', String(filters.page))
  if (filters.pageSize) q.set('pageSize', String(filters.pageSize))
  const res = await fetcher(`/api/admin/ReturnRequests?${q}`)
  if (!res.ok) await readError(res)
  const data = (await res.json()) as AdminReturnListResponse
  return {
    ...data,
    allCount: data.allCount ?? data.totalCount,
    pendingCount: data.pendingCount ?? 0,
    approvedCount: data.approvedCount ?? 0,
    rejectedCount: data.rejectedCount ?? 0,
    completedCount: data.completedCount ?? 0,
  }
}

export async function getAdminReturn(id: number, fetcher: ApiFetcher): Promise<AdminReturnDetail> {
  const res = await fetcher(`/api/admin/ReturnRequests/${id}`)
  if (!res.ok) await readError(res)
  return res.json()
}

export async function updateAdminReturnStatus(
  id: number,
  body: { status: number; adminNote?: string | null },
  fetcher: ApiFetcher,
): Promise<AdminReturnDetail> {
  const res = await fetcher(`/api/admin/ReturnRequests/${id}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) await readError(res)
  return res.json()
}
