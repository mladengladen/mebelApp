import type { ApiFetcher } from '../../shop/cart/api/cartApi'

export type StockStateDto = {
  state: string
  stockLeft: number | null
}

export type LowStockItem = {
  variantId: number
  articleId: number
  articleName: string
  articleNameEn: string | null
  sku: string
  stock: number
  stockState: StockStateDto
}

export type DashboardSummary = {
  storeDate: string
  ordersToday: number
  revenueToday: number
  lowStockCount: number
  lowStockPreview: LowStockItem[]
}

export type BestSellingArticle = {
  articleId: number
  articleName: string
  articleNameEn: string | null
  quantitySold: number
  revenue: number
  thumbUrl?: string | null
}

export type RevenuePoint = {
  date: string
  revenue: number
  orders: number
}

export type OrdersByStatus = {
  status: number
  count: number
}

export type AnalysisSummary = {
  fromDate: string
  toDate: string
  totalOrders: number
  totalRevenue: number
  totalUnitsSold: number
  bestSellingArticles: BestSellingArticle[]
  revenueOverTime: RevenuePoint[]
  ordersByStatus: OrdersByStatus[]
  lowStockItems: LowStockItem[]
}

async function readError(res: Response) {
  const err = await res.json().catch(() => ({}))
  throw Object.assign(new Error('analytics_error'), {
    status: res.status,
    code: (err as { code?: string }).code,
  })
}

export async function getDashboardSummary(fetcher: ApiFetcher): Promise<DashboardSummary> {
  const res = await fetcher('/api/admin/Analytics/dashboard')
  if (!res.ok) await readError(res)
  return res.json()
}

export async function getAnalysisSummary(
  query: { fromDate?: string; toDate?: string },
  fetcher: ApiFetcher,
): Promise<AnalysisSummary> {
  const qs = new URLSearchParams()
  if (query.fromDate) qs.set('fromDate', query.fromDate)
  if (query.toDate) qs.set('toDate', query.toDate)
  const suffix = qs.toString() ? `?${qs}` : ''
  const res = await fetcher(`/api/admin/Analytics${suffix}`)
  if (!res.ok) await readError(res)
  return res.json()
}

export async function openHangfireDashboard(fetcher: ApiFetcher): Promise<void> {
  const res = await fetcher('/api/admin/hangfire-session', { method: 'POST' })
  if (res.status === 404) {
    throw Object.assign(new Error('hangfire_disabled'), { code: 'HangfireDisabled' })
  }
  if (!res.ok) await readError(res)
  window.open('/hangfire', '_blank', 'noopener,noreferrer')
}

export function articleDisplayName(
  item: { articleName: string; articleNameEn: string | null },
  locale: 'mk' | 'en',
): string {
  if (locale === 'en' && item.articleNameEn?.trim()) return item.articleNameEn.trim()
  return item.articleName
}
