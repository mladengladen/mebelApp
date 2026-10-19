import type { ApiFetcher } from '../../cart/api/cartApi'
import { formatStoreDate } from '../../../../lib/formatStoreDateTime'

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
  articleNameEn: string | null
  sku: string | null
  sizeMk: string | null
  sizeEn: string | null
  colorMk: string | null
  colorEn: string | null
  angleMk: string | null
  angleEn: string | null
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

/** `#ORD… · 19 Oct 2026 · Chair name (Color/Size)` */
export function formatEligibleReturnLabel(item: EligibleReturnItem, locale: 'mk' | 'en'): string {
  const name =
    locale === 'en' && item.articleNameEn?.trim()
      ? item.articleNameEn.trim()
      : item.articleName
  const pick = (mk: string | null, en: string | null) => {
    const preferred = locale === 'en' ? en || mk : mk || en
    return preferred?.trim() || null
  }
  const variants = [pick(item.colorMk, item.colorEn), pick(item.sizeMk, item.sizeEn), pick(item.angleMk, item.angleEn)].filter(
    (v): v is string => Boolean(v),
  )
  const variantPart = variants.length ? ` (${variants.join('/')})` : ''
  return `${item.orderNumber} · ${formatStoreDate(item.orderCompletedAt, locale)} · ${name}${variantPart}`
}

export function clampReturnQuantity(value: number, eligibleMax: number): number {
  const max = Math.max(1, eligibleMax)
  if (!Number.isFinite(value)) return 1
  if (value < 1) return 1
  if (value > max) return max
  return Math.trunc(value)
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
