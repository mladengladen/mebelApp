import type { ApiFetcher } from '../../shop/cart/api/cartApi'

export type AdminSettlement = {
  id: number
  name: string
  municipality?: string | null
  isActive: boolean
  deliveryFee?: number | null
}

export type AdminSettlementListResponse = {
  items: AdminSettlement[]
  allCount: number
  activeCount: number
  inactiveCount: number
}

export type CreateAdminSettlement = {
  name: string
  municipality?: string | null
  deliveryFee?: string | null
  isActive: boolean
}

export type UpdateAdminSettlement = {
  name?: string
  municipality?: string | null
  isActive: boolean
  deliveryFee?: string | null
}

async function readError(res: Response) {
  const err = await res.json().catch(() => ({}))
  return { status: res.status, code: (err as { code?: string }).code }
}

export async function listAdminSettlements(
  filters: { search?: string; isActive?: boolean },
  fetcher: ApiFetcher,
): Promise<AdminSettlementListResponse> {
  const q = new URLSearchParams()
  if (filters.search?.trim()) q.set('search', filters.search.trim())
  if (filters.isActive != null) q.set('isActive', String(filters.isActive))
  const suffix = q.toString() ? `?${q}` : ''
  const res = await fetcher(`/api/admin/Settlements${suffix}`)
  if (!res.ok) throw Object.assign(new Error('settlements_load_failed'), await readError(res))
  const data = await res.json()
  // Compat: older mock/API returned a bare array.
  if (Array.isArray(data)) {
    const items = data as AdminSettlement[]
    const activeCount = items.filter((s) => s.isActive).length
    return {
      items,
      allCount: items.length,
      activeCount,
      inactiveCount: items.length - activeCount,
    }
  }
  return data as AdminSettlementListResponse
}

export async function createAdminSettlement(
  body: CreateAdminSettlement,
  fetcher: ApiFetcher,
): Promise<AdminSettlement> {
  const res = await fetcher('/api/admin/Settlements', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw Object.assign(new Error('settlements_create_failed'), await readError(res))
  return res.json()
}

export async function updateAdminSettlement(
  id: number,
  body: UpdateAdminSettlement,
  fetcher: ApiFetcher,
): Promise<AdminSettlement> {
  const res = await fetcher(`/api/admin/Settlements/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw Object.assign(new Error('settlements_save_failed'), await readError(res))
  return res.json()
}
