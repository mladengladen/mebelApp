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

/** Sizes and Angles were removed from the catalog; only Colors remain as an option list. */
type OptionKind = 'Colors'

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

/** No sortOrder: new categories go last among their siblings; order changes use `reorderCategories`. */
export type UpsertCategory = {
  parentId?: number | null
  name: string
  nameEn?: string | null
  slug?: string | null
  isActive: boolean
}

/** Saves the order of the categories that share `parentId` (null = top level), first to last. */
export async function reorderCategories(
  parentId: number | null,
  orderedIds: number[],
  fetcher: ApiFetcher,
): Promise<void> {
  const res = await fetcher('/api/admin/Categories/reorder', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ parentId, orderedIds }),
  })
  if (!res.ok) await readError(res)
}

export type UniqueCheckResource = 'Articles' | 'Categories' | 'Colors' | 'Promotions' | 'Materials' | 'FabricMaterials' | 'Fabrics'

/**
 * Optional duplicate check (`GET /api/admin/{resource}/exists`). Returns whether the value is
 * taken, or null when the API has no such endpoint (the save itself then reports the conflict).
 */
export async function checkValueExists(
  resource: UniqueCheckResource,
  params: { field: 'name' | 'slug' | 'sku'; value: string; excludeId?: number | null; parentId?: number | null },
  fetcher: ApiFetcher,
): Promise<boolean | null> {
  const q = new URLSearchParams({ field: params.field, value: params.value })
  if (params.excludeId != null) q.set('excludeId', String(params.excludeId))
  if (params.parentId != null) q.set('parentId', String(params.parentId))
  try {
    const res = await fetcher(`/api/admin/${resource}/exists?${q}`)
    if (!res.ok) return null
    const body = (await res.json()) as { exists?: boolean }
    return typeof body.exists === 'boolean' ? body.exists : null
  } catch {
    return null
  }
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
  /** Article default price. */
  price?: number
  thumbUrl: string | null
  createdAt: string
}

export type AdminArticleListResponse = {
  items: AdminArticleListItem[]
  totalCount: number
  page: number
  pageSize: number
  /** Chip counts: same search/category filter, ignoring isActive. */
  allCount: number
  activeCount: number
  inactiveCount: number
}

export type AdminArticleActive = {
  id: number
  isActive: boolean
}

export type AdminVariant = {
  id?: number | null
  name?: string | null
  sku: string
  customSku?: string | null
  /** Material of the fabric (combo axis). Structure material is article-level only. */
  fabricMaterialId?: number | null
  fabricId?: number | null
  colorId?: number | null
  /** Effective dimensions/price (article default or custom override). */
  width?: number | null
  height?: number | null
  depth?: number | null
  price?: number
  customWidth?: number | null
  customHeight?: number | null
  customDepth?: number | null
  customPrice?: number | null
  isActive: boolean
  isDefault?: boolean
  imageId?: number | null
  /** Ordered gallery image ids for this variant (preferred over single imageId). */
  imageIds?: number[] | null
  isDeleted?: boolean
  rowVersionBase64?: string | null
  delete?: boolean
}

export type AdminArticleImage = {
  id: number
  sortOrder: number
  imgPath?: string | null
  fillColor?: string | null
  /** Nested image URLs from the API (`AdminArticleImageDto.Urls`). */
  urls?: { thumbnail?: string | null; card?: string | null; full?: string | null }
  /** Flattened convenience fields after normalize. */
  thumbUrl?: string | null
  cardUrl?: string | null
  fullUrl?: string | null
}

export type StagedImage = {
  stagingId: string
  urls: { thumbnail?: string | null; card?: string | null; full?: string | null }
}

export type UpsertAdminImage = {
  id?: number | null
  stagingId?: string | null
  fillColor?: string | null
}

export type UpsertAdminVariant = {
  id?: number | null
  name?: string | null
  customSku?: string | null
  fabricMaterialId?: number | null
  fabricId?: number | null
  colorId?: number | null
  customWidth?: number | null
  customHeight?: number | null
  customDepth?: number | null
  customPrice?: number | null
  isActive: boolean
  isDefault: boolean
  imageId?: number | null
  imageStagingId?: string | null
  /** Ordered multi-image links (id and/or stagingId per entry). */
  images?: { id?: number | null; stagingId?: string | null }[] | null
  delete?: boolean
  rowVersionBase64?: string | null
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
  /** Article-level defaults. */
  width?: number | null
  height?: number | null
  depth?: number | null
  price?: number
  imgPath: string | null
  thumbUrl: string | null
  cardUrl: string | null
  fullUrl: string | null
  images: AdminArticleImage[]
  /** Structure of the furniture (article-level only). */
  materialIds: number[]
  /** Materials of fabrics offered for variants. */
  fabricMaterialIds: number[]
  fabricIds: number[]
  colorIds: number[]
  specifications: { key: string; keyEn?: string | null; value: string; valueEn?: string | null }[]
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
  width?: number | null
  height?: number | null
  depth?: number | null
  price: number
  materialIds: number[]
  fabricMaterialIds: number[]
  fabricIds: number[]
  colorIds: number[]
  specifications: { key: string; keyEn?: string | null; value: string; valueEn?: string | null }[]
  images?: UpsertAdminImage[] | null
  variants: UpsertAdminVariant[]
}

/** Material / FabricMaterial / Fabric admin options (separate from Colors). */
export type AdminNamedOption = {
  id: number
  nameMk: string
  nameEn: string | null
  hexCode?: string | null
  imgPath?: string | null
  /** API may send imageUrl; we normalize to thumbUrl for list swatches. */
  imageUrl?: string | null
  thumbUrl?: string | null
  sortOrder: number
  isActive: boolean
  inUse: boolean
}

export type UpsertNamedOption = {
  nameMk: string
  nameEn?: string | null
  hexCode?: string | null
  sortOrder: number
  isActive: boolean
}

type NamedKind = 'Materials' | 'FabricMaterials' | 'Fabrics'

function normalizeNamedOption(item: AdminNamedOption): AdminNamedOption {
  return {
    ...item,
    thumbUrl: item.thumbUrl ?? item.imageUrl ?? null,
  }
}

export async function listNamedOptions(kind: NamedKind, fetcher: ApiFetcher): Promise<AdminNamedOption[]> {
  const res = await fetcher(`/api/admin/${kind}`)
  if (!res.ok) await readError(res)
  const data = (await res.json()) as AdminNamedOption[]
  return data.map(normalizeNamedOption)
}

export async function createNamedOption(kind: NamedKind, body: UpsertNamedOption, fetcher: ApiFetcher): Promise<AdminNamedOption> {
  const res = await fetcher(`/api/admin/${kind}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) await readError(res)
  return normalizeNamedOption(await res.json())
}

export async function updateNamedOption(
  kind: NamedKind,
  id: number,
  body: UpsertNamedOption,
  fetcher: ApiFetcher,
): Promise<AdminNamedOption> {
  const res = await fetcher(`/api/admin/${kind}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) await readError(res)
  return normalizeNamedOption(await res.json())
}

export async function deleteNamedOption(kind: NamedKind, id: number, fetcher: ApiFetcher): Promise<void> {
  const res = await fetcher(`/api/admin/${kind}/${id}`, { method: 'DELETE' })
  if (!res.ok) await readError(res)
}

export async function uploadFabricImage(id: number, file: File, fetcher: ApiFetcher): Promise<AdminNamedOption> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetcher(`/api/admin/Fabrics/${id}/image`, { method: 'POST', body: form })
  if (!res.ok) await readError(res)
  return normalizeNamedOption(await res.json())
}

export function normalizeAdminImage(img: AdminArticleImage): AdminArticleImage {
  return {
    ...img,
    thumbUrl: img.thumbUrl ?? img.urls?.thumbnail ?? null,
    cardUrl: img.cardUrl ?? img.urls?.card ?? null,
    fullUrl: img.fullUrl ?? img.urls?.full ?? null,
  }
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
  const data = (await res.json()) as AdminArticleListResponse
  return {
    ...data,
    allCount: data.allCount ?? data.totalCount,
    activeCount: data.activeCount ?? 0,
    inactiveCount: data.inactiveCount ?? 0,
  }
}

export async function setArticleActive(
  id: number,
  isActive: boolean,
  fetcher: ApiFetcher,
): Promise<AdminArticleActive> {
  const res = await fetcher(`/api/admin/Articles/${id}/active`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isActive }),
  })
  if (!res.ok) await readError(res)
  return res.json()
}

export async function getArticle(id: number, fetcher: ApiFetcher): Promise<AdminArticleDetail> {
  const res = await fetcher(`/api/admin/Articles/${id}`)
  if (!res.ok) await readError(res)
  const detail = (await res.json()) as AdminArticleDetail & { attributes?: { key: string; value: string }[] }
  return {
    ...detail,
    specifications: detail.specifications ?? detail.attributes ?? [],
    images: (detail.images ?? []).map(normalizeAdminImage),
  }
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

/** Stages a cropped article image (3:2) before create/update; returns a staging id. */
export async function stageArticleImage(file: File, fetcher: ApiFetcher): Promise<StagedImage> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetcher('/api/admin/Articles/images/stage', { method: 'POST', body: form })
  if (!res.ok) await readError(res)
  return res.json()
}

/** Adds one image to an existing article's gallery (the file is already cropped to 3:2). */
export async function uploadArticleImage(id: number, file: File, fetcher: ApiFetcher): Promise<AdminArticleImage> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetcher(`/api/admin/Articles/${id}/images`, { method: 'POST', body: form })
  if (!res.ok) await readError(res)
  return normalizeAdminImage(await res.json())
}

export async function deleteArticleImage(id: number, imageId: number, fetcher: ApiFetcher): Promise<void> {
  const res = await fetcher(`/api/admin/Articles/${id}/images/${imageId}`, { method: 'DELETE' })
  if (!res.ok) await readError(res)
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

export type AdminPromotionArticle = {
  articleId: number
  discountType: number
  value: number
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
  articles: AdminPromotionArticle[]
  createdAt: string
  updatedAt: string | null
}

export type UpsertPromotion = {
  name: string
  nameEn?: string | null
  showAsBanner: boolean
  status: number
  isLimited: boolean
  startDate?: string | null
  endDate?: string | null
  articles: AdminPromotionArticle[]
  resolveConflicts?: string | null
  /** From POST /api/admin/Promotions/banner/stage — required when showAsBanner and no existing image. */
  bannerStagingId?: string | null
}

export type StagedBanner = { stagingId: string; url: string }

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

/** Stages a cropped banner (3:1) before create/update; pass `stagingId` as `bannerStagingId`. */
export async function stagePromotionBanner(file: File, fetcher: ApiFetcher): Promise<StagedBanner> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetcher('/api/admin/Promotions/banner/stage', { method: 'POST', body: form })
  if (!res.ok) await readError(res)
  return res.json()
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
