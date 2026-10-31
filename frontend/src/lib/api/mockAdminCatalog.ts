// Mock-mode stand-in for the admin catalog endpoints (colors, categories, articles with a
// gallery, promotions), so the admin forms can be tried without the API. Sign in with an email
// containing "admin" to open /admin. State lives in memory: a page reload resets the demo data.
// Only used when VITE_USE_MOCK=true; real validation and rules live on the server.
import type {
  AdminArticleDetail,
  AdminArticleImage,
  AdminCategory,
  AdminNamedOption,
  AdminOption,
  AdminPromotionDetail,
  AdminVariant,
  UpsertArticle,
} from '../../features/admin/api/adminCatalogApi'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const noContent = () => new Response(null, { status: 204 })
const conflict = (code: string) => json({ code }, 409)

const photo = (name: string): AdminArticleImage => ({
  id: 0,
  thumbUrl: `/images/demo/product-${name}-320.webp`,
  cardUrl: `/images/demo/product-${name}-800.webp`,
  fullUrl: `/images/demo/product-${name}-1400.webp`,
  sortOrder: 0,
})

let seq = 1000
const nextId = () => (seq += 1)

let colors: AdminOption[] = [
  { id: 1, nameMk: 'Сива', nameEn: 'Gray', hexCode: '#8A8A8A', sortOrder: 0, isActive: true, inUse: true },
  { id: 2, nameMk: 'Беж', nameEn: 'Beige', hexCode: '#D2B48C', sortOrder: 1, isActive: true, inUse: true },
  { id: 3, nameMk: 'Коњак', nameEn: 'Cognac', hexCode: '#9A5B34', sortOrder: 2, isActive: true, inUse: true },
]

let materials: AdminNamedOption[] = [
  { id: 1, nameMk: 'Даб', nameEn: 'Oak', sortOrder: 0, isActive: true, inUse: true },
  { id: 2, nameMk: 'Метал', nameEn: 'Metal', sortOrder: 1, isActive: true, inUse: false },
  { id: 3, nameMk: 'Орев', nameEn: 'Walnut', sortOrder: 2, isActive: true, inUse: true },
]

let fabricMaterials: AdminNamedOption[] = [
  { id: 1, nameMk: 'Памук', nameEn: 'Cotton', sortOrder: 0, isActive: true, inUse: true },
  { id: 2, nameMk: 'Полиестер', nameEn: 'Polyester', sortOrder: 1, isActive: true, inUse: true },
  { id: 3, nameMk: 'Волна', nameEn: 'Wool', sortOrder: 2, isActive: true, inUse: false },
]

let fabrics: AdminNamedOption[] = [
  { id: 1, nameMk: 'Кадифе', nameEn: 'Velvet', hexCode: '#4A3728', thumbUrl: null, sortOrder: 0, isActive: true, inUse: true },
  { id: 2, nameMk: 'Лен', nameEn: 'Linen', hexCode: '#C4B7A6', thumbUrl: null, sortOrder: 1, isActive: true, inUse: true },
  { id: 3, nameMk: 'Букле', nameEn: 'Bouclé', hexCode: '#E8E0D5', thumbUrl: null, sortOrder: 2, isActive: true, inUse: true },
]

type CategoryRow = Omit<AdminCategory, 'articleCount' | 'childCount'>
let categories: CategoryRow[] = [
  { id: 1, parentId: null, name: 'Каучи', nameEn: 'Sofas', slug: 'sofas', sortOrder: 0, isActive: true },
  { id: 2, parentId: null, name: 'Маси', nameEn: 'Tables', slug: 'tables', sortOrder: 1, isActive: true },
  { id: 3, parentId: null, name: 'Столици', nameEn: 'Chairs', slug: 'chairs', sortOrder: 2, isActive: true },
  { id: 4, parentId: 1, name: 'Аголни каучи', nameEn: 'Corner sofas', slug: 'corner-sofas', sortOrder: 0, isActive: true },
  { id: 5, parentId: 3, name: 'Лаунџ столици', nameEn: 'Lounge chairs', slug: 'lounge-chairs', sortOrder: 0, isActive: true },
]

function variant(
  id: number,
  sku: string,
  fabricMaterialId: number | null,
  fabricId: number | null,
  colorId: number | null,
  w: number,
  h: number,
  d: number,
  price: number,
  isDefault: boolean,
  imageId: number | null,
  name?: string | null,
): AdminVariant {
  return {
    id,
    name: name ?? null,
    sku,
    customSku: null,
    fabricMaterialId,
    fabricId,
    colorId,
    width: w,
    height: h,
    depth: d,
    price,
    customWidth: null,
    customHeight: null,
    customDepth: null,
    customPrice: null,
    isActive: true,
    isDefault,
    imageId,
    imageIds: imageId != null ? [imageId] : [],
    rowVersionBase64: 'AA==',
  }
}

const withId = (img: AdminArticleImage, id: number): AdminArticleImage => ({ ...img, id, sortOrder: id })

let articles: AdminArticleDetail[] = [
  {
    id: 1,
    categoryId: 4,
    name: 'Скопје аголна кауч',
    nameEn: 'Skopje Corner Sofa',
    slug: 'skopje-corner-sofa',
    description: 'Удобна аголна кауч за дневна соба.',
    descriptionEn: 'Comfortable corner sofa for the living room.',
    isActive: true,
    imgPath: null,
    thumbUrl: photo('corner-sofa').thumbUrl,
    cardUrl: photo('corner-sofa').cardUrl,
    fullUrl: photo('corner-sofa').fullUrl,
    images: [withId(photo('corner-sofa'), 11), withId(photo('lounge-chair'), 12)],
    width: 200,
    height: 85,
    depth: 90,
    price: 45990,
    materialIds: [1],
    fabricMaterialIds: [1, 2],
    fabricIds: [1, 2],
    colorIds: [1, 2, 3],
    specifications: [
      { key: 'Материјал', value: 'Штоф' },
      { key: 'Стил', value: 'Современ' },
    ],
    variants: [
      variant(101, 'SOFA-101', 1, 1, 1, 200, 85, 90, 45990, true, 11, 'Gray velvet'),
      variant(102, 'SOFA-102', 1, 2, 2, 200, 85, 90, 42990, false, 12, 'Beige linen'),
    ],
    createdAt: new Date().toISOString(),
    updatedAt: null,
  },
  {
    id: 2,
    categoryId: 2,
    name: 'Охрид трпезариска маса',
    nameEn: 'Ohrid Dining Table',
    slug: 'ohrid-dining-table',
    description: 'Трпезариска маса од даб.',
    descriptionEn: 'Oak wood dining table.',
    isActive: true,
    imgPath: null,
    thumbUrl: photo('dining-table').thumbUrl,
    cardUrl: photo('dining-table').cardUrl,
    fullUrl: photo('dining-table').fullUrl,
    images: [withId(photo('dining-table'), 21)],
    width: 200,
    height: 75,
    depth: 90,
    price: 18990,
    materialIds: [1],
    fabricMaterialIds: [],
    fabricIds: [],
    colorIds: [],
    specifications: [{ key: 'Материјал', value: 'Даб' }],
    variants: [variant(201, 'TBL-201', null, null, null, 200, 75, 90, 18990, true, 21, 'Oak')],
    createdAt: new Date().toISOString(),
    updatedAt: null,
  },
  {
    id: 3,
    categoryId: 5,
    name: 'Тетово лаунџ столица',
    nameEn: 'Tetovo Lounge Chair',
    slug: 'tetovo-lounge-chair',
    description: 'Мека лаунџ столица за читање.',
    descriptionEn: 'Soft lounge chair for reading corners.',
    isActive: true,
    imgPath: null,
    thumbUrl: photo('lounge-chair').thumbUrl,
    cardUrl: photo('lounge-chair').cardUrl,
    fullUrl: photo('lounge-chair').fullUrl,
    images: [withId(photo('lounge-chair'), 31)],
    width: 75,
    height: 90,
    depth: 80,
    price: 14990,
    materialIds: [3],
    fabricMaterialIds: [1],
    fabricIds: [3],
    colorIds: [2],
    specifications: [{ key: 'Стил', value: 'Скандинавски' }],
    variants: [variant(301, 'CHR-301', 1, 3, 2, 75, 90, 80, 14990, true, 31, 'Beige bouclé')],
    createdAt: new Date().toISOString(),
    updatedAt: null,
  },
  {
    id: 4,
    categoryId: 1,
    name: 'Куманово кауч',
    nameEn: 'Kumanovo Sofa',
    slug: 'kumanovo-sofa',
    description: 'Тросед за семејна дневна соба.',
    descriptionEn: 'Three-seater sofa for family living rooms.',
    isActive: false,
    imgPath: null,
    thumbUrl: photo('corner-sofa').thumbUrl,
    cardUrl: photo('corner-sofa').cardUrl,
    fullUrl: photo('corner-sofa').fullUrl,
    images: [withId(photo('corner-sofa'), 41)],
    width: 220,
    height: 88,
    depth: 95,
    price: 38990,
    materialIds: [1],
    fabricMaterialIds: [2],
    fabricIds: [1],
    colorIds: [1],
    specifications: [],
    variants: [variant(401, 'SOFA-401', 2, 1, 1, 220, 88, 95, 38990, true, 41, 'Gray velvet')],
    createdAt: new Date().toISOString(),
    updatedAt: null,
  },
]

let promotions: AdminPromotionDetail[] = [
  {
    id: 1,
    name: 'Пролетна понуда',
    nameEn: 'Spring offer',
    showAsBanner: true,
    imgPath: null,
    bannerUrl: '/images/banner-sofa-1600.webp',
    discountType: 1,
    value: 10,
    status: 2,
    isLimited: false,
    startDate: null,
    endDate: null,
    articles: [{ articleId: 1, discountType: 1, value: 10 }],
    createdAt: new Date().toISOString(),
    updatedAt: null,
  },
  {
    id: 2,
    name: 'Викенд попуст',
    nameEn: 'Weekend discount',
    showAsBanner: false,
    imgPath: null,
    bannerUrl: null,
    discountType: 1,
    value: 15,
    status: 1,
    isLimited: true,
    startDate: new Date().toISOString(),
    endDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    articles: [
      { articleId: 2, discountType: 1, value: 15 },
      { articleId: 3, discountType: 1, value: 10 },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: null,
  },
]

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const norm = (s: string | null | undefined) => (s ?? '').trim().toLowerCase()

function categoryOut(c: CategoryRow): AdminCategory {
  return {
    ...c,
    articleCount: articles.filter((a) => a.categoryId === c.id).length,
    childCount: categories.filter((x) => x.parentId === c.id).length,
  }
}

function categoryName(id: number) {
  return categories.find((c) => c.id === id)?.name ?? ''
}

function bodyOf(init: RequestInit): Record<string, unknown> {
  return typeof init.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {}
}

/** Gives a saved article's variants ids / generated SKUs and keeps the legacy single-image fields in sync. */
function finishArticle(a: AdminArticleDetail): AdminArticleDetail {
  a.variants = a.variants
    .filter((v) => !v.delete)
    .map((v) => {
      const id = v.id ?? nextId()
      const customSku = v.customSku?.trim() || null
      return { ...v, id, sku: customSku ?? (v.sku || `SKU-${id}`), customSku, rowVersionBase64: 'AA==', delete: false }
    })
  if (!a.variants.some((v) => v.isDefault) && a.variants[0]) a.variants[0].isDefault = true
  const first = a.images[0]
  a.thumbUrl = first?.thumbUrl ?? null
  a.cardUrl = first?.cardUrl ?? null
  a.fullUrl = first?.fullUrl ?? null
  return a
}

function skuTaken(a: AdminArticleDetail, exceptId: number | null) {
  const mine = a.variants.map((v) => norm(v.customSku)).filter(Boolean)
  return articles.some((o) => o.id !== exceptId && o.variants.some((v) => mine.includes(norm(v.customSku))))
}

function exists(resource: string, params: URLSearchParams): Response {
  const field = params.get('field')
  const value = norm(params.get('value'))
  const exclude = Number(params.get('excludeId') || 0)
  const parent = params.has('parentId') ? Number(params.get('parentId')) : null
  let taken = false
  if (resource === 'Colors') {
    taken = field === 'name' && colors.some((c) => c.id !== exclude && (norm(c.nameMk) === value || norm(c.nameEn) === value))
  }
  if (resource === 'Materials') {
    taken = field === 'name' && materials.some((c) => c.id !== exclude && (norm(c.nameMk) === value || norm(c.nameEn) === value))
  }
  if (resource === 'FabricMaterials') {
    taken =
      field === 'name' &&
      fabricMaterials.some((c) => c.id !== exclude && (norm(c.nameMk) === value || norm(c.nameEn) === value))
  }
  if (resource === 'Fabrics') {
    taken = field === 'name' && fabrics.some((c) => c.id !== exclude && (norm(c.nameMk) === value || norm(c.nameEn) === value))
  }
  if (resource === 'Categories') {
    taken = categories.some(
      (c) =>
        c.id !== exclude &&
        (field === 'slug' ? norm(c.slug) === value : (c.parentId ?? null) === parent && (norm(c.name) === value || norm(c.nameEn) === value)),
    )
  }
  if (resource === 'Articles') {
    if (field === 'sku') taken = articles.some((a) => a.id !== exclude && a.variants.some((v) => norm(v.customSku ?? v.sku) === value))
    else taken = articles.some((a) => a.id !== exclude && (field === 'slug' ? norm(a.slug) === value : norm(a.name) === value || norm(a.nameEn) === value))
  }
  if (resource === 'Promotions') taken = promotions.some((p) => p.id !== exclude && (norm(p.name) === value || norm(p.nameEn) === value))
  return json({ exists: taken })
}

const ROUTE =
  /^\/api\/admin\/(Colors|Materials|FabricMaterials|Fabrics|Categories|Articles|Promotions)(?:\/([^/]+))?(?:\/(images|banner|image)(?:\/(\d+|stage))?)?$/

export function tryMockAdminCatalog(path: string, method: string, url: URL, init: RequestInit): Response | null {
  if (path === '/api/admin/Translate' && method === 'POST') return json({ translatedText: null, available: false })

  {
    const activeMatch = path.match(/^\/api\/admin\/Articles\/(\d+)\/active$/)
    if (activeMatch && method === 'POST') {
      const articleId = Number(activeMatch[1])
      const body = bodyOf(init) as { isActive?: boolean }
      const found = articles.find((a) => a.id === articleId)
      if (!found) return json({ code: 'NotFound' }, 404)
      found.isActive = Boolean(body.isActive)
      return json({ id: found.id, isActive: found.isActive })
    }
  }

  // Stage before the article exists: POST /api/admin/Articles/images/stage
  if (path === '/api/admin/Articles/images/stage' && method === 'POST') {
    const file = (init.body instanceof FormData ? init.body.get('file') : null) as File | null
    const src = file ? URL.createObjectURL(file) : '/images/demo/product-chair-800.webp'
    return json({
      stagingId: crypto.randomUUID(),
      urls: { thumbnail: src, card: src, full: src },
    })
  }
  if (path === '/api/admin/Promotions/banner/stage' && method === 'POST') {
    const file = (init.body instanceof FormData ? init.body.get('file') : null) as File | null
    const src = file ? URL.createObjectURL(file) : '/images/banner-sofa-1600.webp'
    return json({ stagingId: crypto.randomUUID(), bannerUrl: src })
  }

  const m = path.match(ROUTE)
  if (!m) return null
  const [, resource, seg, sub, subId] = m

  if (seg === 'exists' && method === 'GET') return exists(resource, url.searchParams)
  const id = seg && /^\d+$/.test(seg) ? Number(seg) : null

  // ---- Colors
  if (resource === 'Colors') {
    if (method === 'GET' && id == null) return json(colors)
    const body = bodyOf(init) as Partial<AdminOption>
    if (method === 'POST' || method === 'PUT') {
      const taken = colors.some((c) => c.id !== id && (norm(c.nameMk) === norm(body.nameMk) || (norm(body.nameEn) !== '' && norm(c.nameEn) === norm(body.nameEn))))
      if (taken) return conflict('NameAlreadyExists')
      if (method === 'POST') {
        const created: AdminOption = {
          id: nextId(),
          nameMk: body.nameMk ?? '',
          nameEn: body.nameEn ?? null,
          hexCode: body.hexCode ?? null,
          sortOrder: body.sortOrder ?? 0,
          isActive: body.isActive ?? true,
          inUse: false,
        }
        colors = [...colors, created]
        return json(created)
      }
      colors = colors.map((c) => (c.id === id ? { ...c, ...body, id: c.id, inUse: c.inUse } : c))
      return json(colors.find((c) => c.id === id))
    }
    if (method === 'DELETE' && id != null) {
      colors = colors.filter((c) => c.id !== id)
      return noContent()
    }
  }

  // ---- Materials (structure)
  if (resource === 'Materials') {
    if (method === 'GET' && id == null) return json(materials)
    const body = bodyOf(init) as Partial<AdminNamedOption>
    if (method === 'POST' || method === 'PUT') {
      const taken = materials.some((c) => c.id !== id && (norm(c.nameMk) === norm(body.nameMk) || (norm(body.nameEn) !== '' && norm(c.nameEn) === norm(body.nameEn))))
      if (taken) return conflict('NameAlreadyExists')
      if (method === 'POST') {
        const created: AdminNamedOption = {
          id: nextId(),
          nameMk: body.nameMk ?? '',
          nameEn: body.nameEn ?? null,
          sortOrder: body.sortOrder ?? 0,
          isActive: body.isActive ?? true,
          inUse: false,
        }
        materials = [...materials, created]
        return json(created)
      }
      materials = materials.map((c) => (c.id === id ? { ...c, ...body, id: c.id, inUse: c.inUse } : c))
      return json(materials.find((c) => c.id === id))
    }
    if (method === 'DELETE' && id != null) {
      materials = materials.filter((c) => c.id !== id)
      return noContent()
    }
  }

  // ---- Fabric materials (material of the fabric — variant combo axis)
  if (resource === 'FabricMaterials') {
    if (method === 'GET' && id == null) return json(fabricMaterials)
    const body = bodyOf(init) as Partial<AdminNamedOption>
    if (method === 'POST' || method === 'PUT') {
      const taken = fabricMaterials.some(
        (c) => c.id !== id && (norm(c.nameMk) === norm(body.nameMk) || (norm(body.nameEn) !== '' && norm(c.nameEn) === norm(body.nameEn))),
      )
      if (taken) return conflict('NameAlreadyExists')
      if (method === 'POST') {
        const created: AdminNamedOption = {
          id: nextId(),
          nameMk: body.nameMk ?? '',
          nameEn: body.nameEn ?? null,
          sortOrder: body.sortOrder ?? 0,
          isActive: body.isActive ?? true,
          inUse: false,
        }
        fabricMaterials = [...fabricMaterials, created]
        return json(created)
      }
      fabricMaterials = fabricMaterials.map((c) => (c.id === id ? { ...c, ...body, id: c.id, inUse: c.inUse } : c))
      return json(fabricMaterials.find((c) => c.id === id))
    }
    if (method === 'DELETE' && id != null) {
      fabricMaterials = fabricMaterials.filter((c) => c.id !== id)
      return noContent()
    }
  }

  // ---- Fabrics
  if (resource === 'Fabrics') {
    if (method === 'GET' && id == null) return json(fabrics)
    if (sub === 'image' && method === 'POST' && id != null) {
      const file = (init.body instanceof FormData ? init.body.get('file') : null) as File | null
      const src = file ? URL.createObjectURL(file) : null
      fabrics = fabrics.map((f) => (f.id === id ? { ...f, thumbUrl: src, imgPath: src } : f))
      return json(fabrics.find((f) => f.id === id))
    }
    const body = bodyOf(init) as Partial<AdminNamedOption>
    if (method === 'POST' || method === 'PUT') {
      const taken = fabrics.some((c) => c.id !== id && (norm(c.nameMk) === norm(body.nameMk) || (norm(body.nameEn) !== '' && norm(c.nameEn) === norm(body.nameEn))))
      if (taken) return conflict('NameAlreadyExists')
      if (method === 'POST') {
        const created: AdminNamedOption = {
          id: nextId(),
          nameMk: body.nameMk ?? '',
          nameEn: body.nameEn ?? null,
          hexCode: body.hexCode ?? null,
          thumbUrl: null,
          sortOrder: body.sortOrder ?? 0,
          isActive: body.isActive ?? true,
          inUse: false,
        }
        fabrics = [...fabrics, created]
        return json(created)
      }
      fabrics = fabrics.map((c) => (c.id === id ? { ...c, ...body, id: c.id, inUse: c.inUse } : c))
      return json(fabrics.find((c) => c.id === id))
    }
    if (method === 'DELETE' && id != null) {
      fabrics = fabrics.filter((c) => c.id !== id)
      return noContent()
    }
  }

  // ---- Categories
  if (resource === 'Categories') {
    if (method === 'GET' && id == null) return json(categories.map(categoryOut))
    if (method === 'PUT' && seg === 'reorder') {
      const { parentId, orderedIds } = bodyOf(init) as { parentId: number | null; orderedIds: number[] }
      categories = categories.map((c) => ((c.parentId ?? null) === (parentId ?? null) && orderedIds.includes(c.id) ? { ...c, sortOrder: orderedIds.indexOf(c.id) } : c))
      return noContent()
    }
    const body = bodyOf(init) as { name?: string; nameEn?: string | null; slug?: string | null; parentId?: number | null; isActive?: boolean }
    if (method === 'POST' || method === 'PUT') {
      const parentId = body.parentId ?? null
      const slug = body.slug?.trim() || slugify(body.nameEn || body.name || '') || `category-${seq + 1}`
      if (categories.some((c) => c.id !== id && (c.parentId ?? null) === parentId && norm(c.name) === norm(body.name))) return conflict('NameAlreadyExists')
      if (categories.some((c) => c.id !== id && norm(c.slug) === norm(slug))) return conflict('SlugAlreadyExists')
      if (method === 'POST') {
        const last = Math.max(-1, ...categories.filter((c) => (c.parentId ?? null) === parentId).map((c) => c.sortOrder))
        const created: CategoryRow = { id: nextId(), parentId, name: body.name ?? '', nameEn: body.nameEn ?? null, slug, sortOrder: last + 1, isActive: body.isActive ?? true }
        categories = [...categories, created]
        return json(categoryOut(created))
      }
      let moved = false
      categories = categories.map((c) => {
        if (c.id !== id) return c
        moved = (c.parentId ?? null) !== parentId
        return { ...c, name: body.name ?? c.name, nameEn: body.nameEn ?? null, slug, parentId, isActive: body.isActive ?? c.isActive }
      })
      if (moved) {
        const last = Math.max(-1, ...categories.filter((c) => c.id !== id && (c.parentId ?? null) === parentId).map((c) => c.sortOrder))
        categories = categories.map((c) => (c.id === id ? { ...c, sortOrder: last + 1 } : c))
      }
      const updated = categories.find((c) => c.id === id)
      return updated ? json(categoryOut(updated)) : json({ code: 'NotFound' }, 404)
    }
    if (method === 'DELETE' && id != null) {
      categories = categories.filter((c) => c.id !== id)
      return noContent()
    }
  }

  // ---- Articles
  if (resource === 'Articles') {
    if (method === 'GET' && id == null) {
      const search = norm(url.searchParams.get('search'))
      const isActiveParam = url.searchParams.get('isActive')
      const page = Math.max(1, Number(url.searchParams.get('page') || 1))
      const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') || 10)))
      const scoped = articles.filter(
        (a) => !search || norm(a.name).includes(search) || norm(a.nameEn).includes(search) || norm(a.slug).includes(search),
      )
      const allCount = scoped.length
      const activeCount = scoped.filter((a) => a.isActive).length
      const inactiveCount = allCount - activeCount
      let filtered = scoped
      if (isActiveParam === 'true') filtered = scoped.filter((a) => a.isActive)
      if (isActiveParam === 'false') filtered = scoped.filter((a) => !a.isActive)
      const start = (page - 1) * pageSize
      const pageItems = filtered.slice(start, start + pageSize).map((a) => ({
        id: a.id,
        name: a.name,
        nameEn: a.nameEn,
        slug: a.slug,
        categoryId: a.categoryId,
        categoryName: categoryName(a.categoryId),
        isActive: a.isActive,
        variantCount: a.variants.length,
        price: a.price,
        thumbUrl: a.thumbUrl,
        createdAt: a.createdAt,
      }))
      return json({
        items: pageItems,
        totalCount: filtered.length,
        page,
        pageSize,
        allCount,
        activeCount,
        inactiveCount,
      })
    }
    if (method === 'GET' && id != null) {
      const found = articles.find((a) => a.id === id)
      return found ? json(found) : json({ code: 'NotFound' }, 404)
    }
    if (sub === 'images' && id != null) {
      const article = articles.find((a) => a.id === id)
      if (!article) return json({ code: 'NotFound' }, 404)
      if (method === 'POST') {
        const file = (init.body instanceof FormData ? init.body.get('file') : null) as File | null
        const src = file ? URL.createObjectURL(file) : null
        const image: AdminArticleImage = { id: nextId(), thumbUrl: src, cardUrl: src, fullUrl: src, sortOrder: article.images.length }
        article.images = [...article.images, image]
        finishArticle(article)
        return json(image)
      }
      if (method === 'DELETE' && subId) {
        article.images = article.images.filter((i) => i.id !== Number(subId))
        article.variants = article.variants.map((v) => (v.imageId === Number(subId) ? { ...v, imageId: null } : v))
        finishArticle(article)
        return noContent()
      }
    }
    if (method === 'POST' || method === 'PUT') {
      const body = bodyOf(init) as Partial<UpsertArticle>
      const slug = body.slug?.trim() || slugify(body.nameEn || body.name || '') || `article-${seq + 1}`
      if (articles.some((a) => a.id !== id && norm(a.name) === norm(body.name))) return conflict('NameAlreadyExists')
      if (articles.some((a) => a.id !== id && norm(a.slug) === norm(slug))) return conflict('SlugAlreadyExists')
      const base = id != null ? articles.find((a) => a.id === id) : null
      const gallery =
        body.images == null
          ? (base?.images ?? [])
          : body.images.map((img, i) => {
              const existing = img.id != null ? base?.images.find((x) => x.id === img.id) : null
              if (existing) return { ...existing, sortOrder: i, fillColor: img.fillColor ?? existing.fillColor }
              const src = '/images/demo/product-chair-800.webp'
              return {
                id: nextId(),
                sortOrder: i,
                fillColor: img.fillColor ?? null,
                thumbUrl: src,
                cardUrl: src,
                fullUrl: src,
              }
            })
      const variants = (body.variants ?? [])
        .filter((v) => !v.delete)
        .map((v, i) => ({
          ...v,
          id: v.id ?? nextId(),
          sku: v.customSku?.trim() || `ART-${String(i + 1).padStart(3, '0')}`,
          customSku: v.customSku ?? null,
          imageId: v.images?.[0]?.id ?? v.imageId ?? null,
          imageIds: (v.images ?? [])
            .map((img) => img.id)
            .filter((id): id is number => id != null),
          isDefault: Boolean(v.isDefault),
        }))
      const next: AdminArticleDetail = {
        id: base?.id ?? nextId(),
        categoryId: body.categoryId ?? base?.categoryId ?? 0,
        name: body.name ?? '',
        nameEn: body.nameEn ?? null,
        slug,
        description: body.description ?? null,
        descriptionEn: body.descriptionEn ?? null,
        isActive: body.isActive ?? true,
        width: body.width ?? base?.width ?? null,
        height: body.height ?? base?.height ?? null,
        depth: body.depth ?? base?.depth ?? null,
        price: body.price ?? base?.price ?? 0,
        imgPath: null,
        thumbUrl: null,
        cardUrl: null,
        fullUrl: null,
        images: gallery,
        materialIds: body.materialIds ?? base?.materialIds ?? [],
        fabricMaterialIds: body.fabricMaterialIds ?? base?.fabricMaterialIds ?? [],
        fabricIds: body.fabricIds ?? base?.fabricIds ?? [],
        colorIds: body.colorIds ?? base?.colorIds ?? [],
        specifications: body.specifications ?? [],
        variants,
        createdAt: base?.createdAt ?? new Date().toISOString(),
        updatedAt: base ? new Date().toISOString() : null,
      }
      if (skuTaken(next, next.id)) return conflict('SkuAlreadyExists')
      finishArticle(next)
      articles = base ? articles.map((a) => (a.id === next.id ? next : a)) : [...articles, next]
      return json(next)
    }
    if (method === 'DELETE' && id != null) {
      articles = articles.filter((a) => a.id !== id)
      return noContent()
    }
  }

  // ---- Promotions
  if (resource === 'Promotions') {
    if (method === 'GET' && id == null) {
      return json(
        promotions.map((p) => ({
          id: p.id,
          name: p.name,
          nameEn: p.nameEn,
          discountType: p.discountType,
          value: p.value,
          status: p.status,
          isLimited: p.isLimited,
          startDate: p.startDate,
          endDate: p.endDate,
          showAsBanner: p.showAsBanner,
          articleCount: p.articles.length,
        })),
      )
    }
    if (method === 'GET' && id != null) {
      const found = promotions.find((p) => p.id === id)
      return found ? json(found) : json({ code: 'NotFound' }, 404)
    }
    if (sub === 'banner' && method === 'POST' && id != null) {
      const file = (init.body instanceof FormData ? init.body.get('file') : null) as File | null
      const src = file ? URL.createObjectURL(file) : null
      promotions = promotions.map((p) => (p.id === id ? { ...p, bannerUrl: src } : p))
      return json(promotions.find((p) => p.id === id))
    }
    if (method === 'POST' || method === 'PUT') {
      const body = bodyOf(init) as Partial<AdminPromotionDetail> & {
        articles?: { articleId: number; discountType: number; value: number }[]
      }
      if (promotions.some((p) => p.id !== id && norm(p.name) === norm(body.name))) return conflict('NameAlreadyExists')
      const base = id != null ? promotions.find((p) => p.id === id) : null
      const articles = body.articles ?? []
      const first = articles[0]
      const next: AdminPromotionDetail = {
        id: base?.id ?? nextId(),
        name: body.name ?? '',
        nameEn: body.nameEn ?? null,
        showAsBanner: body.showAsBanner ?? false,
        imgPath: null,
        bannerUrl: base?.bannerUrl ?? null,
        discountType: first?.discountType ?? 1,
        value: first?.value ?? 10,
        status: body.status ?? 1,
        isLimited: body.isLimited ?? false,
        startDate: body.startDate ?? null,
        endDate: body.endDate ?? null,
        articles,
        createdAt: base?.createdAt ?? new Date().toISOString(),
        updatedAt: base ? new Date().toISOString() : null,
      }
      promotions = base ? promotions.map((p) => (p.id === next.id ? next : p)) : [...promotions, next]
      return json(next)
    }
    if (method === 'DELETE' && id != null) {
      promotions = promotions.filter((p) => p.id !== id)
      return noContent()
    }
  }

  return null
}
