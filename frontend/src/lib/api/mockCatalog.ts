import type { PriceDto } from '../../components/price/Price'

type StockState = { state: string; stockLeft: number | null }
type Images = { thumbnail: string | null; card: string | null; full: string | null }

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

function img(hue: number): Images {
  // CSS-friendly SVG data URLs so preview works offline with no /media
  const svg = (w: number, h: number) =>
    `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
        <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(${hue} 28% 32%)"/>
          <stop offset="100%" stop-color="hsl(${hue + 25} 35% 62%)"/>
        </linearGradient></defs>
        <rect width="${w}" height="${h}" fill="url(#g)"/>
        <rect x="${w * 0.15}" y="${h * 0.55}" width="${w * 0.45}" height="${h * 0.22}" rx="12" fill="#f3ebe0" opacity="0.9"/>
      </svg>`,
    )}`
  return { thumbnail: svg(200, 150), card: svg(600, 450), full: svg(1200, 900) }
}

const categories = [
  {
    id: 1,
    name: 'Sofas',
    slug: 'sofas',
    parentId: null,
    sortOrder: 0,
    children: [] as { id: number; name: string; slug: string; parentId: number; sortOrder: number; children: [] }[],
  },
  { id: 2, name: 'Tables', slug: 'tables', parentId: null, sortOrder: 1, children: [] },
  { id: 3, name: 'Chairs', slug: 'chairs', parentId: null, sortOrder: 2, children: [] },
]

const articles = [
  {
    id: 1,
    name: 'Skopje Corner Sofa',
    slug: 'skopje-corner-sofa',
    categorySlug: 'sofas',
    categoryName: 'Sofas',
    description: 'Comfortable corner sofa for the living room.',
    images: img(28),
    price: price(45990, 41391, 1),
    showFrom: true,
    stockState: { state: 'InStock', stockLeft: null } as StockState,
    hasPromotion: true,
    attributes: [
      { key: 'Material', value: 'Fabric' },
      { key: 'Style', value: 'Contemporary' },
    ],
    availableSizes: [
      { id: 1, name: '200x90 cm', hexCode: null },
      { id: 2, name: '180x90 cm', hexCode: null },
    ],
    availableColors: [
      { id: 1, name: 'Gray', hexCode: '#8a8a8a' },
      { id: 2, name: 'Beige', hexCode: '#d2b48c' },
    ],
    availableAngles: [
      { id: 1, name: 'Left', hexCode: null },
      { id: 2, name: 'Right', hexCode: null },
    ],
    variants: [
      {
        id: 101,
        sku: 'SOFA-SKP-200-GRAY-L',
        sizeId: 1,
        colorId: 1,
        angleId: 1,
        price: price(45990, 41391, 1),
        stockState: { state: 'InStock', stockLeft: null },
        isActive: true,
      },
      {
        id: 102,
        sku: 'SOFA-SKP-200-GRAY-R',
        sizeId: 1,
        colorId: 1,
        angleId: 2,
        price: price(45990, 41391, 1),
        stockState: { state: 'InStock', stockLeft: null },
        isActive: true,
      },
      {
        id: 103,
        sku: 'SOFA-SKP-180-BEIGE-L',
        sizeId: 2,
        colorId: 2,
        angleId: 1,
        price: price(42990, 38691, 1),
        stockState: { state: 'LowStock', stockLeft: 3 },
        isActive: true,
      },
    ],
  },
  {
    id: 2,
    name: 'Ohrid Dining Table',
    slug: 'ohrid-dining-table',
    categorySlug: 'tables',
    categoryName: 'Tables',
    description: 'Oak wood dining table.',
    images: img(32),
    price: price(18990, 18990),
    showFrom: false,
    stockState: { state: 'InStock', stockLeft: null } as StockState,
    hasPromotion: false,
    attributes: [{ key: 'Material', value: 'Oak' }],
    availableSizes: [{ id: 1, name: '200x90 cm', hexCode: null }],
    availableColors: [] as { id: number; name: string; hexCode: string | null }[],
    availableAngles: [] as { id: number; name: string; hexCode: string | null }[],
    variants: [
      {
        id: 201,
        sku: 'TBL-OHR-200',
        sizeId: 1,
        colorId: null,
        angleId: null,
        price: price(18990, 18990),
        stockState: { state: 'InStock', stockLeft: null },
        isActive: true,
      },
    ],
  },
  {
    id: 3,
    name: 'Bitola Chair',
    slug: 'bitola-chair',
    categorySlug: 'chairs',
    categoryName: 'Chairs',
    description: 'Upholstered chair.',
    images: img(210),
    price: price(4990, 4990),
    showFrom: false,
    stockState: { state: 'LowStock', stockLeft: 2 } as StockState,
    hasPromotion: false,
    attributes: [{ key: 'Material', value: 'Fabric' }],
    availableSizes: [] as { id: number; name: string; hexCode: string | null }[],
    availableColors: [
      { id: 1, name: 'Gray', hexCode: '#8a8a8a' },
      { id: 2, name: 'Beige', hexCode: '#d2b48c' },
    ],
    availableAngles: [] as { id: number; name: string; hexCode: string | null }[],
    variants: [
      {
        id: 301,
        sku: 'CHR-BTL-GRAY',
        sizeId: null,
        colorId: 1,
        angleId: null,
        price: price(4990, 4990),
        stockState: { state: 'InStock', stockLeft: null },
        isActive: true,
      },
      {
        id: 302,
        sku: 'CHR-BTL-BEIGE',
        sizeId: null,
        colorId: 2,
        angleId: null,
        price: price(4990, 4990),
        stockState: { state: 'LowStock', stockLeft: 2 },
        isActive: true,
      },
    ],
  },
  {
    id: 4,
    name: 'Prilep Lounge Chair',
    slug: 'prilep-lounge-chair',
    categorySlug: 'chairs',
    categoryName: 'Chairs',
    description: 'Soft lounge chair for reading corners.',
    images: img(18),
    price: price(12990, 10990, 2),
    showFrom: false,
    stockState: { state: 'InStock', stockLeft: null } as StockState,
    hasPromotion: true,
    attributes: [{ key: 'Material', value: 'Leatherette' }],
    availableSizes: [] as { id: number; name: string; hexCode: string | null }[],
    availableColors: [{ id: 3, name: 'Cognac', hexCode: '#9a5b34' }],
    availableAngles: [] as { id: number; name: string; hexCode: string | null }[],
    variants: [
      {
        id: 401,
        sku: 'CHR-PRL-COG',
        sizeId: null,
        colorId: 3,
        angleId: null,
        price: price(12990, 10990, 2),
        stockState: { state: 'InStock', stockLeft: null },
        isActive: true,
      },
    ],
  },
]

const filterOptions = {
  colors: [
    { id: 1, name: 'Gray', hexCode: '#8a8a8a' },
    { id: 2, name: 'Beige', hexCode: '#d2b48c' },
    { id: 3, name: 'Cognac', hexCode: '#9a5b34' },
  ],
  sizes: [
    { id: 1, name: '200x90 cm', hexCode: null },
    { id: 2, name: '180x90 cm', hexCode: null },
  ],
  angles: [
    { id: 1, name: 'Left', hexCode: null },
    { id: 2, name: 'Right', hexCode: null },
  ],
}

const banners = [
  {
    promotionId: 1,
    name: 'Spring offer — 10% off sofas',
    imageUrl: img(28).card,
    articleSlug: 'skopje-corner-sofa',
  },
]

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function cardOf(a: (typeof articles)[number]) {
  return {
    id: a.id,
    name: a.name,
    slug: a.slug,
    categorySlug: a.categorySlug,
    images: a.images,
    price: a.price,
    showFrom: a.showFrom,
    stockState: a.stockState,
    hasPromotion: a.hasPromotion,
  }
}

export function tryMockApi(input: string, init: RequestInit = {}): Response | null {
  const url = new URL(input, 'http://mock.local')
  const path = url.pathname
  const method = (init.method ?? 'GET').toUpperCase()

  if (method !== 'GET') {
    // Auth/profile/etc. — quiet success so UI does not explode in mock preview
    if (path.startsWith('/api/auth/refresh')) return jsonResponse({ accessToken: null }, 401)
    if (path.startsWith('/api/')) return jsonResponse(null, 204)
    return null
  }

  if (path === '/api/categories') return jsonResponse(categories)
  if (path === '/api/filter-options') return jsonResponse(filterOptions)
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
    const inStock = url.searchParams.get('inStock') === 'true'
    const minPrice = Number(url.searchParams.get('minPrice') || '')
    const maxPrice = Number(url.searchParams.get('maxPrice') || '')
    const colorIds = url.searchParams.getAll('colorIds').map(Number).filter(Boolean)
    const sizeIds = url.searchParams.getAll('sizeIds').map(Number).filter(Boolean)
    const angleIds = url.searchParams.getAll('angleIds').map(Number).filter(Boolean)
    const sort = url.searchParams.get('sort') ?? 'newest'
    const page = Math.max(1, Number(url.searchParams.get('page') || 1))
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') || 24)))

    if (category) list = list.filter((a) => a.categorySlug === category)
    if (search) list = list.filter((a) => a.name.toLowerCase().includes(search) || a.description.toLowerCase().includes(search))
    if (inStock) list = list.filter((a) => a.stockState.state !== 'OutOfStock')
    if (!Number.isNaN(minPrice) && url.searchParams.has('minPrice')) list = list.filter((a) => a.price.finalPrice >= minPrice)
    if (!Number.isNaN(maxPrice) && url.searchParams.has('maxPrice')) list = list.filter((a) => a.price.finalPrice <= maxPrice)
    if (colorIds.length) list = list.filter((a) => a.variants.some((v) => v.colorId != null && colorIds.includes(v.colorId)))
    if (sizeIds.length) list = list.filter((a) => a.variants.some((v) => v.sizeId != null && sizeIds.includes(v.sizeId)))
    if (angleIds.length) list = list.filter((a) => a.variants.some((v) => v.angleId != null && angleIds.includes(v.angleId)))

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
    const items = list.slice((page - 1) * pageSize, page * pageSize).map(cardOf)
    return jsonResponse({ items, page, pageSize, totalCount, totalPages })
  }

  const detailsMatch = path.match(/^\/api\/articles\/([^/]+)$/)
  if (detailsMatch) {
    const slug = decodeURIComponent(detailsMatch[1])
    const article = articles.find((a) => a.slug === slug)
    if (!article) return jsonResponse({ code: 'NotFound' }, 404)
    return jsonResponse(article)
  }

  return null
}
