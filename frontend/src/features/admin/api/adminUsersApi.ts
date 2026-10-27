import type { ApiFetcher } from '../../shop/cart/api/cartApi'

export type AdminUserListItem = {
  id: number
  email: string
  firstName: string
  lastName: string
  phone: string | null
  role: number
  emailVerified: boolean
  isActive: boolean
  isOrderingBlocked: boolean
  createdAt: string
}

export type AdminUserListResponse = {
  items: AdminUserListItem[]
  totalCount: number
  page: number
  pageSize: number
}

async function readError(res: Response) {
  const err = await res.json().catch(() => ({}))
  throw Object.assign(new Error('users_error'), {
    status: res.status,
    code: (err as { code?: string }).code,
  })
}

export async function listAdminUsers(
  query: {
    search?: string
    role?: string
    isActive?: string
    isOrderingBlocked?: string
    page?: number
    pageSize?: number
  },
  fetcher: ApiFetcher,
): Promise<AdminUserListResponse> {
  const qs = new URLSearchParams()
  if (query.search) qs.set('search', query.search)
  if (query.role) qs.set('role', query.role)
  if (query.isActive) qs.set('isActive', query.isActive)
  if (query.isOrderingBlocked) qs.set('isOrderingBlocked', query.isOrderingBlocked)
  if (query.page) qs.set('page', String(query.page))
  if (query.pageSize) qs.set('pageSize', String(query.pageSize))
  const suffix = qs.toString() ? `?${qs}` : ''
  const res = await fetcher(`/api/admin/Users${suffix}`)
  if (!res.ok) await readError(res)
  return res.json()
}

export async function setAdminUserActive(
  id: number,
  isActive: boolean,
  fetcher: ApiFetcher,
): Promise<AdminUserListItem> {
  const res = await fetcher(`/api/admin/Users/${id}/active`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isActive }),
  })
  if (!res.ok) await readError(res)
  return res.json()
}

export async function setAdminUserOrderingBlocked(
  id: number,
  isOrderingBlocked: boolean,
  fetcher: ApiFetcher,
): Promise<AdminUserListItem> {
  const res = await fetcher(`/api/admin/Users/${id}/ordering-block`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isOrderingBlocked }),
  })
  if (!res.ok) await readError(res)
  return res.json()
}

export async function softDeleteAdminUser(id: number, fetcher: ApiFetcher): Promise<void> {
  const res = await fetcher(`/api/admin/Users/${id}`, { method: 'DELETE' })
  if (!res.ok) await readError(res)
}
