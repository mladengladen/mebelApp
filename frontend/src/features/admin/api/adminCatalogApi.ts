import type { ApiFetcher } from '../../shop/cart/api/cartApi'

async function readError(res: Response) {
  const err = await res.json().catch(() => ({}))
  throw Object.assign(new Error('admin_catalog_error'), {
    status: res.status,
    code: (err as { code?: string }).code,
    params: (err as { params?: unknown }).params,
  })
}

export type AdminOption = {
  id: number
  nameMk: string
  nameEn: string | null
  hexCode: string | null
  sortOrder: number
  isActive: boolean
  inUse: boolean
}

export type UpsertOption = {
  nameMk: string
  nameEn?: string | null
  hexCode?: string | null
  sortOrder: number
  isActive: boolean
}

type OptionKind = 'Colors' | 'Sizes' | 'Angles'

export async function listOptions(kind: OptionKind, fetcher: ApiFetcher): Promise<AdminOption[]> {
  const res = await fetcher(`/api/admin/${kind}`)
  if (!res.ok) await readError(res)
  return res.json()
}

export async function createOption(kind: OptionKind, body: UpsertOption, fetcher: ApiFetcher): Promise<AdminOption> {
  const res = await fetcher(`/api/admin/${kind}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) await readError(res)
  return res.json()
}

export async function updateOption(
  kind: OptionKind,
  id: number,
  body: UpsertOption,
  fetcher: ApiFetcher,
): Promise<AdminOption> {
  const res = await fetcher(`/api/admin/${kind}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) await readError(res)
  return res.json()
}

export async function deleteOption(kind: OptionKind, id: number, fetcher: ApiFetcher): Promise<void> {
  const res = await fetcher(`/api/admin/${kind}/${id}`, { method: 'DELETE' })
  if (!res.ok) await readError(res)
}

export async function translateMkToEn(
  text: string,
  fetcher: ApiFetcher,
): Promise<{ translatedText: string | null; available: boolean }> {
  const res = await fetcher('/api/admin/Translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!res.ok) await readError(res)
  return res.json()
}

export type AdminCategory = {
  id: number
  parentId: number | null
  name: string
  nameEn: string | null
  slug: string
  sortOrder: number
  isActive: boolean
  articleCount: number
  childCount: number
}

export type UpsertCategory = {
  parentId?: number | null
  name: string
  nameEn?: string | null
  slug?: string | null
  sortOrder: number
  isActive: boolean
}

export async function listCategories(fetcher: ApiFetcher): Promise<AdminCategory[]> {
  const res = await fetcher('/api/admin/Categories')
  if (!res.ok) await readError(res)
  return res.json()
}

export async function createCategory(body: UpsertCategory, fetcher: ApiFetcher): Promise<AdminCategory> {
  const res = await fetcher('/api/admin/Categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) await readError(res)
  return res.json()
}

export async function updateCategory(id: number, body: UpsertCategory, fetcher: ApiFetcher): Promise<AdminCategory> {
  const res = await fetcher(`/api/admin/Categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) await readError(res)
  return res.json()
}

export async function deleteCategory(id: number, fetcher: ApiFetcher): Promise<void> {
  const res = await fetcher(`/api/admin/Categories/${id}`, { method: 'DELETE' })
  if (!res.ok) await readError(res)
}

export type AdminArticleListItem = {
  id: number
  name: string
  nameEn: string | null
  slug: string
  categoryId: number
  categoryName: string
  isActive: boolean
  variantCount: number
  thumbUrl: string | null
  createdAt: string
}

export type AdminArticleListResponse = {
  items: AdminArticleListItem[]
  totalCount: number
  page: number
  pageSize: number
}

export type AdminVariant = {
  id?: number | null
  sku: string
  sizeId?: number | null
  colorId?: number | null
  angleId?: number | null
  price: number
  stock: number
  isActive: boolean
  isDeleted?: boolean
  rowVersionBase64?: string | null
  delete?: boolean
}

export type AdminArticleDetail = {
  id: number
  categoryId: number
  name: string
  nameEn: string | null
  slug: string
  description: string | null
  descriptionEn: string | null
  isActive: boolean
  imgPath: string | null
  thumbUrl: string | null
  cardUrl: string | null
  fullUrl: string | null
  attributes: { key: string; value: string }[]
  variants: AdminVariant[]
  createdAt: string
  updatedAt: string | null
}

export type UpsertArticle = {
  categoryId: number
  name: string
  nameEn?: string | null
  slug?: string | null
  description?: string | null
  descriptionEn?: string | null
  isActive: boolean
  attributes: { key: string; value: string }[]
  variants: AdminVariant[]
}

export async function listArticles(
  params: { search?: string; categoryId?: number; isActive?: boolean; page?: number; pageSize?: number },
  fetcher: ApiFetcher,
): Promise<AdminArticleListResponse> {
  const q = new URLSearchParams()
  if (params.search) q.set('search', params.search)
  if (params.categoryId != null) q.set('categoryId', String(params.categoryId))
  if (params.isActive != null) q.set('isActive', String(params.isActive))
  if (params.page) q.set('page', String(params.page))
  if (params.pageSize) q.set('pageSize', String(params.pageSize))
  const res = await fetcher(`/api/admin/Articles?${q}`)
  if (!res.ok) await readError(res)
  return res.json()
}

export async function getArticle(id: number, fetcher: ApiFetcher): Promise<AdminArticleDetail> {
  const res = await fetcher(`/api/admin/Articles/${id}`)
  if (!res.ok) await readError(res)
  return res.json()
}

export async function createArticle(body: UpsertArticle, fetcher: ApiFetcher): Promise<AdminArticleDetail> {
  const res = await fetcher('/api/admin/Articles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) await readError(res)
  return res.json()
}

export async function updateArticle(
  id: number,
  body: UpsertArticle,
  fetcher: ApiFetcher,
): Promise<AdminArticleDetail> {
  const res = await fetcher(`/api/admin/Articles/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) await readError(res)
  return res.json()
}

export async function deleteArticle(id: number, fetcher: ApiFetcher): Promise<void> {
  const res = await fetcher(`/api/admin/Articles/${id}`, { method: 'DELETE' })
  if (!res.ok) await readError(res)
}

export async function uploadArticleImage(
  id: number,
  file: File,
  fetcher: ApiFetcher,
): Promise<AdminArticleDetail> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetcher(`/api/admin/Articles/${id}/image`, { method: 'POST', body: form })
  if (!res.ok) await readError(res)
  return res.json()
}

export type AdminPromotionListItem = {
  id: number
  name: string
  nameEn: string | null
  discountType: number
  value: number
  status: number
  isLimited: boolean
  startDate: string | null
  endDate: string | null
  showAsBanner: boolean
  articleCount: number
}

export type AdminPromotionDetail = {
  id: number
  name: string
  nameEn: string | null
  showAsBanner: boolean
  imgPath: string | null
  bannerUrl: string | null
  discountType: number
  value: number
  status: number
  isLimited: boolean
  startDate: string | null
  endDate: string | null
  articleIds: number[]
  createdAt: string
  updatedAt: string | null
}

export type UpsertPromotion = {
  name: string
  nameEn?: string | null
  showAsBanner: boolean
  discountType: number
  value: number
  status: number
  isLimited: boolean
  startDate?: string | null
  endDate?: string | null
  articleIds: number[]
  resolveConflicts?: string | null
}

export type PromotionConflict = {
  articleId: number
  articleName: string
  existingPromotionId: number
  existingPromotionName: string
}

export async function listPromotions(fetcher: ApiFetcher): Promise<AdminPromotionListItem[]> {
  const res = await fetcher('/api/admin/Promotions')
  if (!res.ok) await readError(res)
  return res.json()
}

export async function getPromotion(id: number, fetcher: ApiFetcher): Promise<AdminPromotionDetail> {
  const res = await fetcher(`/api/admin/Promotions/${id}`)
  if (!res.ok) await readError(res)
  return res.json()
}

export async function createPromotion(body: UpsertPromotion, fetcher: ApiFetcher): Promise<AdminPromotionDetail> {
  const res = await fetcher('/api/admin/Promotions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) await readError(res)
  return res.json()
}

export async function updatePromotion(
  id: number,
  body: UpsertPromotion,
  fetcher: ApiFetcher,
): Promise<AdminPromotionDetail> {
  const res = await fetcher(`/api/admin/Promotions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) await readError(res)
  return res.json()
}

export async function deletePromotion(id: number, fetcher: ApiFetcher): Promise<void> {
  const res = await fetcher(`/api/admin/Promotions/${id}`, { method: 'DELETE' })
  if (!res.ok) await readError(res)
}

export async function uploadPromotionBanner(
  id: number,
  file: File,
  fetcher: ApiFetcher,
): Promise<AdminPromotionDetail> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetcher(`/api/admin/Promotions/${id}/banner`, { method: 'POST', body: form })
  if (!res.ok) await readError(res)
  return res.json()
}
