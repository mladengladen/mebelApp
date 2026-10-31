import type { PriceDto } from '../../components/price/Price'
import { tryMockAdminCatalog } from './mockAdminCatalog'
import { tryMockAdminOps } from './mockAdminOps'
import { tryMockCheckout, type MockVariant } from './mockCheckout'
import { tryMockAccount } from './mockAccount'

type StockState = { state: string; stockLeft: number | null }
type Images = { thumbnail: string | null; card: string | null; full: string | null }
type Option = { id: number; name: string; hexCode: string | null }

function price(original: number, final: number, promoId: number | null = null): PriceDto {
  const discountAmount = Math.round((original - final) * 100) / 100
  return {
    originalPrice: original,
    finalPrice: final,
    discountAmount,
    discountPercent: discountAmount > 0 ? Math.round((discountAmount / original) * 100) : null,
    hasPromotion: discountAmount > 0,
    promotionId: discountAmount > 0 ? promoId : null,
  }
}

/** Demo product photos in public/images/demo (Unsplash License), in the API's three versions. */
function photo(name: string): Images {
  const base = `/images/demo/product-${name}`
  return { thumbnail: `${base}-320.webp`, card: `${base}-800.webp`, full: `${base}-1400.webp` }
}

type MockCategory = { id: number; name: string; slug: string; parentId: number | null; sortOrder: number; children: MockCategory[] }

const categories: MockCategory[] = [
  {
    id: 1,
    name: 'Sofas',
    slug: 'sofas',
    parentId: null,
    sortOrder: 0,
    children: [{ id: 4, name: 'Corner sofas', slug: 'corner-sofas', parentId: 1, sortOrder: 0, children: [] }],
  },
  { id: 2, name: 'Tables', slug: 'tables', parentId: null, sortOrder: 1, children: [] },
  {
    id: 3,
    name: 'Chairs',
    slug: 'chairs',
    parentId: null,
    sortOrder: 2,
    children: [{ id: 5, name: 'Lounge chairs', slug: 'lounge-chairs', parentId: 3, sortOrder: 0, children: [] }],
  },
]

/** The slug of a category plus its parent's, so a main category also lists its subcategories' articles. */
function slugScope(slug: string): string[] {
  const own = categories.flatMap((c) => [c, ...c.children]).find((c) => c.slug === slug)
  if (!own) return [slug]
  const parent = categories.find((c) => c.id === own.parentId)
  return parent ? [own.slug, parent.slug] : [own.slug]
}

const COLORS: Option[] = [
  { id: 1, name: 'Gray', hexCode: '#8a8a8a' },
  { id: 2, name: 'Beige', hexCode: '#d2b48c' },
  { id: 3, name: 'Cognac', hexCode: '#9a5b34' },
]
const colorsOf = (...ids: number[]) => COLORS.filter((c) => ids.includes(c.id))

const MATERIALS: Option[] = [
  { id: 1, name: 'Oak', hexCode: null },
  { id: 2, name: 'Metal', hexCode: null },
]
const FABRIC_MATERIALS: Option[] = [
  { id: 1, name: 'Cotton', hexCode: null },
  { id: 2, name: 'Polyester', hexCode: null },
]
const FABRICS: Option[] = [
  { id: 1, name: 'Velvet', hexCode: '#4A3728' },
  { id: 2, name: 'Linen', hexCode: '#C4B7A6' },
  { id: 3, name: 'Bouclé', hexCode: '#E8E0D5' },
]
const materialsOf = (...ids: number[]) => MATERIALS.filter((m) => ids.includes(m.id))
const fabricMaterialsOf = (...ids: number[]) => FABRIC_MATERIALS.filter((m) => ids.includes(m.id))
const fabricsOf = (...ids: number[]) => FABRICS.filter((f) => ids.includes(f.id))

type MockVariantRow = {
  id: number
  sku: string
  name?: string | null
  fabricMaterialId?: number | null
  fabricId?: number | null
  colorId: number | null
  width: number | null
  height: number | null
  depth: number | null
  price: PriceDto
  stockState: StockState
  isActive: boolean
  isDefault: boolean
  image: Images | null
}

const inStock: StockState = { state: 'InStock', stockLeft: null }

const articles = [
  {
    id: 1,
    name: 'Skopje Corner Sofa',
    slug: 'skopje-corner-sofa',
    categorySlug: 'corner-sofas',
    categoryName: 'Corner sofas',
    description: 'Comfortable corner sofa for the living room.',
    images: photo('corner-sofa'),
    gallery: [photo('corner-sofa'), photo('lounge-chair'), photo('chair')],
    price: price(45990, 41391, 1),
    showFrom: true,
    stockState: inStock,
    hasPromotion: true,
    specifications: [
      { key: 'Material', value: 'Fabric' },
      { key: 'Style', value: 'Contemporary' },
    ],
    availableMaterials: materialsOf(1),
    availableFabricMaterials: fabricMaterialsOf(1, 2),
    availableColors: colorsOf(1, 2),
    availableFabrics: fabricsOf(1, 2),
    defaultVariantId: 101,
    variants: [
      {
        id: 101,
        sku: 'SOFA-SKP-200-GRAY',
        name: 'Gray velvet',
        fabricMaterialId: 1,
        fabricId: 1,
        colorId: 1,
        width: 200,
        height: 85,
        depth: 90,
        price: price(45990, 41391, 1),
        stockState: inStock,
        isActive: true,
        isDefault: true,
        image: photo('corner-sofa'),
      },
      {
        id: 102,
        sku: 'SOFA-SKP-240-GRAY',
        name: 'Gray velvet wide',
        fabricMaterialId: 1,
        fabricId: 1,
        colorId: 1,
        width: 240,
        height: 85,
        depth: 100,
        price: price(52990, 47691, 1),
        stockState: inStock,
        isActive: true,
        isDefault: false,
        image: photo('corner-sofa'),
      },
      {
        id: 103,
        sku: 'SOFA-SKP-200-BEIGE',
        name: 'Beige linen',
        fabricMaterialId: 1,
        fabricId: 2,
        colorId: 2,
        width: 200,
        height: 85,
        depth: 90,
        price: price(42990, 38691, 1),
        stockState: inStock,
        isActive: true,
        isDefault: false,
        image: photo('lounge-chair'),
      },
    ] as MockVariantRow[],
  },
  {
    id: 2,
    name: 'Ohrid Dining Table',
    slug: 'ohrid-dining-table',
    categorySlug: 'tables',
    categoryName: 'Tables',
    description: 'Oak wood dining table.',
    images: photo('dining-table'),
    gallery: [photo('dining-table')],
    price: price(18990, 18990),
    showFrom: false,
    stockState: inStock,
    hasPromotion: false,
    specifications: [{ key: 'Material', value: 'Oak' }],
    availableMaterials: materialsOf(1),
    availableFabricMaterials: [] as Option[],
    availableColors: [] as Option[],
    availableFabrics: [] as Option[],
    defaultVariantId: 201,
    variants: [
      {
        id: 201,
        sku: 'TBL-OHR-200',
        fabricMaterialId: null,
        fabricId: null,
        colorId: null,
        width: 200,
        height: 75,
        depth: 90,
        price: price(18990, 18990),
        stockState: inStock,
        isActive: true,
        isDefault: true,
        image: null,
      },
    ] as MockVariantRow[],
  },
  {
    id: 3,
    name: 'Bitola Chair',
    slug: 'bitola-chair',
    categorySlug: 'chairs',
    categoryName: 'Chairs',
    description: 'Upholstered chair.',
    images: photo('chair'),
    gallery: [photo('chair'), photo('lounge-chair')],
    price: price(4990, 4990),
    showFrom: false,
    stockState: inStock,
    hasPromotion: false,
    specifications: [{ key: 'Material', value: 'Fabric' }],
    availableMaterials: materialsOf(2),
    availableFabricMaterials: fabricMaterialsOf(2),
    availableColors: colorsOf(1, 2),
    availableFabrics: fabricsOf(1),
    defaultVariantId: 301,
    variants: [
      {
        id: 301,
        sku: 'CHR-BTL-GRAY',
        fabricMaterialId: 2,
        fabricId: 1,
        colorId: 1,
        width: 45,
        height: 90,
        depth: 50,
        price: price(4990, 4990),
        stockState: inStock,
        isActive: true,
        isDefault: true,
        image: photo('chair'),
      },
      {
        id: 302,
        sku: 'CHR-BTL-BEIGE',
        fabricMaterialId: 2,
        fabricId: 1,
        colorId: 2,
        width: 45,
        height: 90,
        depth: 50,
        price: price(4990, 4990),
        stockState: inStock,
        isActive: true,
        isDefault: false,
        image: photo('lounge-chair'),
      },
    ] as MockVariantRow[],
  },
  {
    id: 4,
    name: 'Prilep Lounge Chair',
    slug: 'prilep-lounge-chair',
    categorySlug: 'lounge-chairs',
    categoryName: 'Lounge chairs',
    description: 'Soft lounge chair for reading corners.',
    images: photo('lounge-chair'),
    gallery: [photo('lounge-chair')],
    price: price(12990, 10990, 2),
    showFrom: false,
    stockState: inStock,
    hasPromotion: true,
    specifications: [{ key: 'Material', value: 'Leatherette' }],
    availableMaterials: materialsOf(1),
    availableFabricMaterials: fabricMaterialsOf(1),
    availableColors: colorsOf(3),
    availableFabrics: fabricsOf(2),
    defaultVariantId: 401,
    variants: [
      {
        id: 401,
        sku: 'CHR-PRL-COG',
        fabricMaterialId: 1,
        fabricId: 2,
        colorId: 3,
        width: 80,
        height: 85,
        depth: 85,
        price: price(12990, 10990, 2),
        stockState: inStock,
        isActive: true,
        isDefault: true,
        image: null,
      },
    ] as MockVariantRow[],
  },
]

type MockArticle = (typeof articles)[number]

const banners = [
  {
    promotionId: 1,
    name: 'Spring offer — 10% off sofas',
    imageUrl: '/images/banner-sofa-1600.webp',
    articleSlug: 'skopje-corner-sofa',
  },
  {
    promotionId: 2,
    name: 'The reading corner — Prilep lounge chair',
    imageUrl: '/images/editorial-texture-1400.webp',
    articleSlug: 'prilep-lounge-chair',
  },
]

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function cardOf(a: MockArticle, colorIds: number[] = []) {
  const matched =
    colorIds.length > 0
      ? a.variants.find((v) => v.colorId != null && colorIds.includes(v.colorId) && v.image) ??
        a.variants.find((v) => v.colorId != null && colorIds.includes(v.colorId))
      : a.variants.find((v) => v.isDefault) ?? a.variants[0]
  return {
    id: a.id,
    name: a.name,
    slug: a.slug,
    categorySlug: a.categorySlug,
    images: matched?.image ?? a.images,
    imageFillColor: null,
    preselectColorId: matched?.colorId ?? null,
    price: a.price,
    showFrom: a.showFrom,
    stockState: a.stockState,
    hasPromotion: a.hasPromotion,
  }
}

function detailsOf(a: MockArticle) {
  return {
    ...a,
    imageFillColor: null,
    gallery: a.gallery.map((images, i) => ({ id: i + 1, sortOrder: i, images, fillColor: null })),
    variants: a.variants.map((v) => {
      const fabricMaterial = a.availableFabricMaterials?.find((m) => m.id === v.fabricMaterialId)
      const fabric = a.availableFabrics.find((f) => f.id === v.fabricId)
      const color = a.availableColors.find((c) => c.id === v.colorId)
      return {
        ...v,
        name: v.name ?? ([fabric?.name, color?.name].filter(Boolean).join(' · ') || null),
        fabricMaterialName: fabricMaterial?.name ?? null,
        fabricName: fabric?.name ?? null,
        colorName: color?.name ?? null,
        dimensions:
          v.width != null || v.height != null || v.depth != null
            ? `${[v.width, v.height, v.depth].filter((n) => n != null).join(' x ')} cm`
            : null,
        imageId: null,
        imageFillColor: null,
      }
    }),
  }
}

function findMockVariant(variantId: number): MockVariant | null {
  for (const a of articles) {
    const v = a.variants.find((x) => x.id === variantId)
    if (v) {
      const fabricMaterial = a.availableFabricMaterials?.find((m) => m.id === v.fabricMaterialId)
      const fabric = a.availableFabrics.find((f) => f.id === v.fabricId)
      const color = a.availableColors.find((c) => c.id === v.colorId)
      const dims =
        v.width != null || v.height != null || v.depth != null
          ? `${[v.width, v.height, v.depth].filter((n) => n != null).join(' x ')} cm`
          : null
      return {
        variantId: v.id,
        articleName: a.name,
        articleSlug: a.slug,
        imageUrl: (v.image ?? a.images).thumbnail,
        price: v.price,
        stockState: v.stockState.state,
        stockLeft: v.stockState.stockLeft,
        fabricMaterialName: fabricMaterial?.name ?? null,
        fabricName: fabric?.name ?? null,
        colorName: color?.name ?? null,
        dimensions: dims,
      }
    }
  }
  return null
}

/** Filter values for the articles inside one category scope (empty slug = every article). */
function filterOptionsFor(slug: string | null) {
  const scope = slug ? slugScope(slug) : null
  const list = scope ? articles.filter((a) => scope.includes(a.categorySlug)) : articles
  const variants = list.flatMap((a) => a.variants)
  const dim = (key: 'width' | 'height' | 'depth') => {
    const values = variants.map((v) => v[key]).filter((n): n is number => n != null)
    return { min: values.length ? Math.min(...values) : null, max: values.length ? Math.max(...values) : null }
  }
  const colorIds = new Set(variants.map((v) => v.colorId).filter((n): n is number => n != null))
  const prices = list.map((a) => a.price.finalPrice)
  return {
    colors: COLORS.filter((c) => colorIds.has(c.id)),
    priceMin: prices.length ? Math.min(...prices) : null,
    priceMax: prices.length ? Math.max(...prices) : null,
    widthMin: dim('width').min,
    widthMax: dim('width').max,
    heightMin: dim('height').min,
    heightMax: dim('height').max,
    depthMin: dim('depth').min,
    depthMax: dim('depth').max,
    hasInStock: list.some((a) => a.stockState.state !== 'OutOfStock'),
  }
}

export function tryMockApi(input: string, init: RequestInit = {}): Response | null {
  const url = new URL(input, 'http://mock.local')
  const path = url.pathname
  const method = (init.method ?? 'GET').toUpperCase()

  const checkout = tryMockCheckout(path, method, init, findMockVariant)
  if (checkout) return checkout
  const account = tryMockAccount(path, method, init)
  if (account) return account
  const admin = tryMockAdminCatalog(path, method, url, init)
  if (admin) return admin
  const adminOps = tryMockAdminOps(path, method, url, init)
  if (adminOps) return adminOps

  if (method !== 'GET') {
    // Auth/profile/etc. — quiet success so UI does not explode in mock preview
    if (path.startsWith('/api/auth/refresh')) return jsonResponse({ accessToken: null }, 401)
    // A 204 must have no body (new Response('null', { status: 204 }) throws).
    if (path.startsWith('/api/')) return new Response(null, { status: 204 })
    return null
  }

  if (path === '/api/categories') return jsonResponse(categories)
  if (path === '/api/filter-options') {
    return jsonResponse(filterOptionsFor(url.searchParams.get('categorySlug') ?? url.searchParams.get('category')))
  }
  if (path === '/api/catalog/suggest') {
    const q = (url.searchParams.get('q') ?? '').trim().toLowerCase()
    if (q.length < 2) return jsonResponse({ articles: [], categories: [] })
    const flatCats = categories.flatMap((c) => [
      { id: c.id, name: c.name, slug: c.slug, parentName: null as string | null },
      ...c.children.map((ch) => ({ id: ch.id, name: ch.name, slug: ch.slug, parentName: c.name as string | null })),
    ])
    const hits = articles.flatMap((a) => {
      const matched = a.variants.find((v) => {
        const fabric = a.availableFabrics.find((f) => f.id === v.fabricId)
        const color = a.availableColors.find((c) => c.id === v.colorId)
        const fabricMaterial = a.availableFabricMaterials?.find((m) => m.id === v.fabricMaterialId)
        const hay = [v.name, fabric?.name, color?.name, fabricMaterial?.name].filter(Boolean).join(' ').toLowerCase()
        return hay.includes(q)
      })
      const articleHit = a.name.toLowerCase().includes(q)
      if (!articleHit && !matched) return []
      const variantLabel =
        matched?.name ??
        a.availableFabrics.find((f) => f.id === matched?.fabricId)?.name ??
        a.availableColors.find((c) => c.id === matched?.colorId)?.name ??
        null
      const name = matched && variantLabel ? `${a.name} — ${variantLabel}` : a.name
      return [
        {
          id: a.id,
          name,
          slug: a.slug,
          categorySlug: a.categorySlug,
          thumbnailUrl: (matched?.image ?? a.images).thumbnail,
          price: a.price,
          preselectColorId: matched?.colorId ?? null,
        },
      ]
    })
    return jsonResponse({
      articles: hits.slice(0, 6),
      categories: flatCats.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 4),
    })
  }
  if (path === '/api/promotions/banners') return jsonResponse(banners)
  if (path === '/api/public-settings') {
    return jsonResponse({
      deliveryFee: '250',
      freeDeliveryThreshold: '5000',
      minimumOrderAmount: '0',
      vatRatePercent: '0',
      storeAddress: 'Skopje',
      contactEmail: 'hello@mebel.local',
      contactPhone: '+389 70 000 000',
      sellerCompanyName: 'Mebel',
      sellerTaxNumber: '',
      sellerAddress: 'Skopje',
      allowStorePickup: true,
    })
  }

  if (path === '/api/articles') {
    let list = [...articles]
    const category = url.searchParams.get('category')
    const search = url.searchParams.get('search')?.toLowerCase()
    const inStockOnly = url.searchParams.get('inStock') === 'true'
    const minPrice = Number(url.searchParams.get('minPrice') || '')
    const maxPrice = Number(url.searchParams.get('maxPrice') || '')
    const colorIds = url.searchParams.getAll('colorIds').map(Number).filter(Boolean)
    const sort = url.searchParams.get('sort') ?? 'newest'
    const page = Math.max(1, Number(url.searchParams.get('page') || 1))
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') || 24)))

    if (category) {
      const scope = slugScope(category)
      list = list.filter((a) => scope.includes(a.categorySlug))
    }
    if (search) list = list.filter((a) => a.name.toLowerCase().includes(search) || a.description.toLowerCase().includes(search))
    if (inStockOnly) list = list.filter((a) => a.stockState.state !== 'OutOfStock')
    if (!Number.isNaN(minPrice) && url.searchParams.has('minPrice')) list = list.filter((a) => a.price.finalPrice >= minPrice)
    if (!Number.isNaN(maxPrice) && url.searchParams.has('maxPrice')) list = list.filter((a) => a.price.finalPrice <= maxPrice)
    if (colorIds.length) list = list.filter((a) => a.variants.some((v) => v.colorId != null && colorIds.includes(v.colorId)))
    // Dimension ranges (cm): an article matches when one of its variants is inside every given range.
    for (const dim of ['width', 'height', 'depth'] as const) {
      const cap = dim.charAt(0).toUpperCase() + dim.slice(1)
      const min = url.searchParams.get(`min${cap}`)
      const max = url.searchParams.get(`max${cap}`)
      if (!min && !max) continue
      list = list.filter((a) =>
        a.variants.some((v) => {
          const value = v[dim]
          if (value == null) return false
          return (!min || value >= Number(min)) && (!max || value <= Number(max))
        }),
      )
    }

    list = (() => {
      switch (sort) {
        case 'price_asc':
          return list.sort((a, b) => a.price.finalPrice - b.price.finalPrice)
        case 'price_desc':
          return list.sort((a, b) => b.price.finalPrice - a.price.finalPrice)
        case 'name':
          return list.sort((a, b) => a.name.localeCompare(b.name))
        default:
          return list.sort((a, b) => b.id - a.id)
      }
    })()

    const totalCount = list.length
    const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / pageSize)
    const items = list.slice((page - 1) * pageSize, page * pageSize).map((a) => cardOf(a, colorIds))
    return jsonResponse({ items, page, pageSize, totalCount, totalPages })
  }

  const detailsMatch = path.match(/^\/api\/articles\/([^/]+)$/)
  if (detailsMatch) {
    const slug = decodeURIComponent(detailsMatch[1])
    const article = articles.find((a) => a.slug === slug)
    if (!article) return jsonResponse({ code: 'NotFound' }, 404)
    return jsonResponse(detailsOf(article))
  }

  return null
}
