import type { ApiFetcher } from '../../shop/cart/api/cartApi'

export type AdminSettlement = {
  id: number
  name: string
  municipality?: string | null
  isActive: boolean
  deliveryFee?: number | null
}

export type UpdateAdminSettlement = {
  isActive: boolean
  deliveryFee?: string | null
}

export async function listAdminSettlements(fetcher: ApiFetcher): Promise<AdminSettlement[]> {
  const res = await fetcher('/api/admin/Settlements')
  if (!res.ok) throw Object.assign(new Error('settlements_load_failed'), { status: res.status })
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
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw Object.assign(new Error('settlements_save_failed'), { status: res.status, code: err.code })
  }
  return res.json()
}
