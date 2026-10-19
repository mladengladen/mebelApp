import type { ApiFetcher } from '../../cart/api/cartApi'

async function readError(res: Response) {
  const err = await res.json().catch(() => ({}))
  throw Object.assign(new Error('return_error'), {
    status: res.status,
    code: (err as { code?: string }).code,
  })
}

export type EligibleReturnItem = {
  orderItemId: number
  orderId: number
  orderNumber: string
  orderCompletedAt: string
  articleName: string
  sku: string | null
  orderedQuantity: number
  alreadyRequestedQuantity: number
  availableQuantity: number
}

export type CustomerReturnRequest = {
  id: number
  orderId: number
  orderNumber: string
  orderItemId: number
  articleName: string
  quantity: number
  reason: string
  imgUrl: string | null
  status: number
  adminNote: string | null
  createdAt: string
  resolvedAt: string | null
}

export async function listEligibleReturnItems(fetcher: ApiFetcher): Promise<EligibleReturnItem[]> {
  const res = await fetcher('/api/return-requests/eligible-items')
  if (!res.ok) await readError(res)
  return res.json()
}

export async function listMyReturnRequests(fetcher: ApiFetcher): Promise<CustomerReturnRequest[]> {
  const res = await fetcher('/api/return-requests')
  if (!res.ok) await readError(res)
  return res.json()
}

export async function createReturnRequest(
  payload: { orderItemId: number; quantity: number; reason: string; image?: File | null },
  fetcher: ApiFetcher,
): Promise<CustomerReturnRequest> {
  const form = new FormData()
  form.append('orderItemId', String(payload.orderItemId))
  form.append('quantity', String(payload.quantity))
  form.append('reason', payload.reason)
  if (payload.image) form.append('image', payload.image)
  const res = await fetcher('/api/return-requests', { method: 'POST', body: form })
  if (!res.ok) await readError(res)
  return res.json()
}
