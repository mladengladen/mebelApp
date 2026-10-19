import type { ApiFetcher } from '../../shop/cart/api/cartApi'

export type AdminSettings = {
  deliveryFee: string
  freeDeliveryThreshold: string
  minimumOrderAmount: string
  vatRatePercent: string
  cancellationWindowMinutes: number
  returnWindowDays: number
  guestSessionDays: number
  paymentTimeoutMinutes: number
  allowDeletedSlugReuse: boolean
  lowStockThreshold: number
  allowStorePickup: boolean
  sellerCompanyName: string
  sellerTaxNumber: string
  sellerAddress: string
  storeAddress: string
  contactEmail: string
  contactPhone: string
}

export async function getAdminSettings(fetcher: ApiFetcher): Promise<AdminSettings> {
  const res = await fetcher('/api/admin/Settings')
  if (!res.ok) throw Object.assign(new Error('settings_load_failed'), { status: res.status })
  return res.json()
}

export async function updateAdminSettings(
  body: AdminSettings,
  fetcher: ApiFetcher,
): Promise<AdminSettings> {
  const res = await fetcher('/api/admin/Settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw Object.assign(new Error('settings_save_failed'), { status: res.status, code: err.code })
  }
  return res.json()
}
