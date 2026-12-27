// Sample storefront data for running the shop without the API or SQL Server.
// Used only when VITE_USE_MOCK=true. Product pictures are placeholder illustrations.
import type { ArticleCardDto, ArticleDetailsDto, CategoryDto } from '../../features/shop/types/catalog'

const price = (originalPrice: number, percent = 0) => {
  const finalPrice = Math.round(originalPrice * (1 - percent / 100))
  return {
    originalPrice,
    finalPrice,
    discountAmount: originalPrice - finalPrice,
    discountPercent: percent || null,
    hasPromotion: percent > 0,
    promotionId: percent ? 1 : null,
  }
}

const picture = (name: string) => {
  const url = `${import.meta.env.BASE_URL}mock/${name}.svg`
  return { thumbnail: url, card: url, full: url }
}

type Lang = 'mk' | 'en'
type Text = Record<Lang, string>

const categories: { id: number; slug: string; name: Text }[] = [
  { id: 1, slug: 'sofas', name: { mk: 'Каучи', en: 'Sofas' } },
  { id: 2, slug: 'armchairs', name: { mk: 'Фотелји', en: 'Armchairs' } },
  { id: 3, slug: 'chairs', name: { mk: 'Столици', en: 'Chairs' } },
  { id: 4, slug: 'tables', name: { mk: 'Маси', en: 'Tables' } },
]

const products = [
  { slug: 'oblak-corner-sofa', category: 'sofas', image: 'corner', price: 45990, off: 10, size: [280, 85, 180],
    name: { mk: 'Аголен кауч Облак', en: 'Cloud Corner Sofa' },
    text: { mk: 'Просторен аголен кауч со длабоки седишта и отстранливи навлаки.', en: 'Spacious corner sofa with deep seats and removable covers.' } },
  { slug: 'breg-3-seater', category: 'sofas', image: 'sofa', price: 32990, off: 0, size: [220, 88, 95],
    name: { mk: 'Тросед Брег', en: 'Shore 3-Seater Sofa' },
    text: { mk: 'Класичен тросед со цврста дрвена рамка и меки перници.', en: 'Classic three-seater with a solid wood frame and soft cushions.' } },
  { slug: 'predvecerje-sofa-bed', category: 'sofas', image: 'bed', price: 27990, off: 0, size: [200, 90, 100],
    name: { mk: 'Кауч-кревет Предвечерје', en: 'Dusk Sofa Bed' },
    text: { mk: 'Дневен кауч што се претвора во кревет за гости.', en: 'Day sofa that turns into a guest bed.' } },
  { slug: 'zar-armchair', category: 'armchairs', image: 'armchair', price: 14990, off: 15, size: [85, 95, 90],
    name: { mk: 'Фотелја Жар', en: 'Ember Armchair' },
    text: { mk: 'Удобна фотелја со широки раце и меко седиште.', en: 'Comfortable armchair with wide arms and a soft seat.' } },
  { slug: 'lipa-dining-chair', category: 'chairs', image: 'dchair', price: 4990, off: 0, size: [45, 90, 52],
    name: { mk: 'Столица Липа', en: 'Linden Dining Chair' },
    text: { mk: 'Лесна трпезарска столица со тапацирано седиште.', en: 'Lightweight dining chair with an upholstered seat.' } },
  { slug: 'fokus-office-chair', category: 'chairs', image: 'office', price: 8990, off: 0, size: [65, 120, 65],
    name: { mk: 'Канцелариска столица Фокус', en: 'Focus Office Chair' },
    text: { mk: 'Ергономска столица со лумбална поддршка.', en: 'Ergonomic chair with lumbar support.' } },
  { slug: 'dabrava-dining-table', category: 'tables', image: 'dtable', price: 21990, off: 0, size: [180, 76, 90],
    name: { mk: 'Трпезариска маса Дабрава', en: 'Grove Dining Table' },
    text: { mk: 'Маса од даб за шест лица.', en: 'Oak table that seats six.' } },
  { slug: 'mir-coffee-table', category: 'tables', image: 'ctable', price: 7990, off: 0, size: [110, 45, 60],
    name: { mk: 'Клуб маса Мир', en: 'Stillness Coffee Table' },
    text: { mk: 'Ниска маса со долна полица.', en: 'Low table with a shelf underneath.' } },
]

type Product = (typeof products)[number]

const card = (p: Product, i: number, lang: Lang): ArticleCardDto => ({
  id: i + 1,
  name: p.name[lang],
  slug: p.slug,
  categorySlug: p.category,
  images: picture(p.image),
  price: price(p.price, p.off),
  showFrom: false,
  hasPromotion: p.off > 0,
})

const details = (p: Product, i: number, lang: Lang): ArticleDetailsDto => {
  const [width, height, depth] = p.size
  return {
    ...card(p, i, lang),
    description: p.text[lang],
    categoryName: categories.find((c) => c.slug === p.category)!.name[lang],
    categorySlug: p.category,
    gallery: [{ id: 1, sortOrder: 0, images: picture(p.image) }],
    specifications: [{ key: lang === 'mk' ? 'Гаранција' : 'Warranty', value: lang === 'mk' ? '2 години' : '2 years' }],
    availableFabrics: [],
    availableColors: [],
    variants: [{ id: i + 1, sku: `DEMO-${i + 1}`, colorId: null, width, height, depth, isDefault: true, price: price(p.price, p.off), isActive: true }],
    defaultVariantId: i + 1,
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const priceCart = (body: string, lang: Lang) => {
  const { items = [] } = JSON.parse(body) as { items?: { variantId: number; quantity: number }[] }
  const lines = items.flatMap(({ variantId, quantity }) => {
    const p = products[variantId - 1]
    if (!p) return []
    const unitPrice = price(p.price, p.off)
    return [{ variantId, quantity, articleName: p.name[lang], articleSlug: p.slug, imageUrl: picture(p.image).thumbnail, unitPrice, lineTotal: unitPrice.finalPrice * quantity, stockState: 'InStock', stockLeft: null }]
  })
  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0)
  return { lines, subtotal, discountTotal: 0, deliveryFee: 0, total: subtotal, vatRatePercent: 18, vatAmount: Math.round(subtotal - subtotal / 1.18), minimumOrderAmount: 0, meetsMinimumOrder: true }
}

/** Returns a sample response for public storefront reads, or null to let the request go to the network. */
export function mockShop(input: string, lang: Lang, method = 'GET', body?: unknown): Response | null {
  const url = new URL(input, 'http://mock')
  const path = url.pathname

  if (method.toUpperCase() === 'POST') {
    if (path === '/api/cart/price') return json(priceCart(String(body), lang))
    if (path === '/api/cart/validate') return json({ ok: true, removedItems: [], cart: priceCart(String(body), lang), errorCode: null })
    return null
  }
  if (method.toUpperCase() !== 'GET') return null

  if (path === '/api/categories') {
    const list: CategoryDto[] = categories.map((c) => ({ id: c.id, slug: c.slug, name: c.name[lang], children: [] }))
    return json(list)
  }
  if (path === '/api/articles') {
    const category = url.searchParams.get('category')
    const sort = url.searchParams.get('sort')
    const items = products.map((p, i) => card(p, i, lang)).filter((a) => !category || a.categorySlug === category)
    if (sort?.startsWith('price')) items.sort((a, b) => (a.price.finalPrice - b.price.finalPrice) * (sort.endsWith('desc') ? -1 : 1))
    return json({ items, page: 1, pageSize: 20, totalCount: items.length, totalPages: 1 })
  }
  if (path.startsWith('/api/articles/')) {
    const i = products.findIndex((p) => path.endsWith(`/${p.slug}`))
    return i < 0 ? json({}, 404) : json(details(products[i], i, lang))
  }
  if (path === '/api/filter-options') return json({ colors: [], priceMin: 4990, priceMax: 45990 })
  if (path === '/api/settlements') return json([{ id: 1, name: lang === 'mk' ? 'Скопје' : 'Skopje' }])
  if (path === '/api/promotions/banners') return json([])
  if (path === '/api/public-settings') {
    return json({
      deliveryFee: '600', freeDeliveryThreshold: '20000', minimumOrderAmount: '0', vatRatePercent: '18',
      storeAddress: 'Skopje', contactEmail: 'demo@example.com', contactPhone: '', sellerCompanyName: 'Mebel (demo)',
      sellerTaxNumber: '', sellerAddress: 'Skopje', allowStorePickup: true,
    })
  }
  if (path === '/api/auth/refresh' || path === '/api/profile') return json({}, 401)
  return null
}
