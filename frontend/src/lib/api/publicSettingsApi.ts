import { apiFetch } from './client'

/** Shape of GET /api/public-settings (decimal values arrive as strings). */
export type PublicSettings = {
  deliveryFee: string
  freeDeliveryThreshold: string
  minimumOrderAmount: string
  vatRatePercent: string
  storeAddress: string
  contactEmail: string
  contactPhone: string
  sellerCompanyName: string
  sellerTaxNumber: string
  sellerAddress: string
  allowStorePickup: boolean
}

let pending: Promise<PublicSettings | null> | null = null

/** One request per page load; shell pieces (announcement bar, footer) share it. A failed load is retried next time. */
export function getPublicSettings(): Promise<PublicSettings | null> {
  pending ??= apiFetch('/api/public-settings')
    .then((res) => (res.ok ? (res.json() as Promise<PublicSettings>) : null))
    .catch(() => null)
    .then((settings) => {
      if (!settings) pending = null
      return settings
    })
  return pending
}
