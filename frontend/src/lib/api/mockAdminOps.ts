// Mock-mode stand-in for non-catalog admin panels (home/analytics, orders, returns,
// users, settings, settlements). Only used when VITE_USE_MOCK=true.
import type {
  AnalysisSummary,
  DashboardSummary,
  LowStockItem,
} from '../../features/admin/api/adminAnalyticsApi'
import type { AdminOrderDetail } from '../../features/admin/api/adminOrdersApi'
import type { AdminReturnDetail } from '../../features/admin/api/adminReturnsApi'
import type { AdminSettings } from '../../features/admin/api/adminSettingsApi'
import type { AdminSettlement } from '../../features/admin/api/adminSettlementsApi'
import type { AdminUserListItem } from '../../features/admin/api/adminUsersApi'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const noContent = () => new Response(null, { status: 204 })

const daysAgo = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d
}
const iso = (d: Date) => d.toISOString()
const ymd = (d: Date) => d.toISOString().slice(0, 10)

const STATUS = { InProcess: 1, Processed: 2, Completed: 3, Canceled: 4 } as const
const PAY = { Pending: 1, Paid: 2, Failed: 3 } as const
const PAY_METHOD = { Card: 1, COD: 2 } as const
const DELIVERY = { Pickup: 1, Delivery: 2 } as const
const RETURN = { Pending: 1, Approved: 2, Rejected: 3, Completed: 4 } as const
const ROLE = { Customer: 1, Admin: 2 } as const

function allowedNextStatuses(order: Pick<AdminOrderDetail, 'status' | 'paymentMethod' | 'paymentStatus'>): number[] {
  const next: number[] = []
  const canPayGate =
    order.paymentMethod !== PAY_METHOD.Card || order.paymentStatus === PAY.Paid

  if (order.status === STATUS.InProcess) {
    if (canPayGate) next.push(STATUS.Processed)
    next.push(STATUS.Canceled)
  } else if (order.status === STATUS.Processed) {
    if (canPayGate) next.push(STATUS.Completed)
    next.push(STATUS.Canceled)
  }
  return next
}

let histSeq = 50
let orders: AdminOrderDetail[] = [
  {
    id: 1,
    orderNumber: 'MB-10041',
    trackingToken: 'trk-mock-10041',
    status: STATUS.InProcess,
    paymentStatus: PAY.Paid,
    paymentMethod: PAY_METHOD.Card,
    deliveryMethod: DELIVERY.Delivery,
    subtotal: 45990,
    discountTotal: 4599,
    deliveryFee: 250,
    total: 41641,
    vatRatePercent: 18,
    vatAmount: 6354,
    currency: 'MKD',
    createdAt: iso(daysAgo(0)),
    contactEmail: 'ana.petrovska@example.com',
    contactPhone: '+389 70 111 222',
    customerLabel: 'Ana Petrovska',
    userId: 11,
    shipFirstName: 'Ana',
    shipLastName: 'Petrovska',
    shipSettlement: 'Skopje',
    shipStreet: 'Partizanski odredi',
    shipStreetNumber: '42',
    shipBuildingNumber: null,
    shipBlockEntrance: 'A',
    shipApartment: '12',
    items: [
      {
        variantId: 101,
        articleName: 'Skopje Corner Sofa',
        sku: 'SOFA-101',
        quantity: 1,
        finalUnitPrice: 41391,
        lineTotal: 41391,
        dimensions: '200×85×90',
        color: 'Gray',
        fabric: 'Velvet',
        material: 'Velvet',
        imageUrl: null,
        colorHex: '#4A3426',
      },
    ],
    history: [
      {
        id: 1,
        oldStatus: null,
        newStatus: STATUS.InProcess,
        note: 'Order placed',
        createdAt: iso(daysAgo(0)),
      },
    ],
    allowedNextStatuses: [],
  },
  {
    id: 2,
    orderNumber: 'MB-10038',
    trackingToken: 'trk-mock-10038',
    status: STATUS.Processed,
    paymentStatus: PAY.Pending,
    paymentMethod: PAY_METHOD.COD,
    deliveryMethod: DELIVERY.Delivery,
    subtotal: 18990,
    discountTotal: 0,
    deliveryFee: 250,
    total: 19240,
    vatRatePercent: 18,
    vatAmount: 2936,
    currency: 'MKD',
    createdAt: iso(daysAgo(1)),
    contactEmail: 'marko.trajkov@example.com',
    contactPhone: '+389 71 333 444',
    customerLabel: 'Marko Trajkov',
    userId: 12,
    shipFirstName: 'Marko',
    shipLastName: 'Trajkov',
    shipSettlement: 'Bitola',
    shipStreet: 'Marshal Tito',
    shipStreetNumber: '15',
    shipBuildingNumber: null,
    shipBlockEntrance: null,
    shipApartment: null,
    items: [
      {
        variantId: 201,
        articleName: 'Ohrid Dining Table',
        sku: 'TBL-201',
        quantity: 1,
        finalUnitPrice: 18990,
        lineTotal: 18990,
        dimensions: '200×75×90',
        color: null,
        fabric: null,
      },
    ],
    history: [
      {
        id: 2,
        oldStatus: null,
        newStatus: STATUS.InProcess,
        note: null,
        createdAt: iso(daysAgo(1)),
      },
      {
        id: 3,
        oldStatus: STATUS.InProcess,
        newStatus: STATUS.Processed,
        note: 'Packed for shipping',
        createdAt: iso(daysAgo(0)),
      },
    ],
    allowedNextStatuses: [],
  },
  {
    id: 3,
    orderNumber: 'MB-10022',
    trackingToken: 'trk-mock-10022',
    status: STATUS.Completed,
    paymentStatus: PAY.Paid,
    paymentMethod: PAY_METHOD.Card,
    deliveryMethod: DELIVERY.Pickup,
    subtotal: 42990,
    discountTotal: 0,
    deliveryFee: 0,
    total: 42990,
    vatRatePercent: 18,
    vatAmount: 6563,
    currency: 'MKD',
    createdAt: iso(daysAgo(5)),
    contactEmail: 'elena.nikolova@example.com',
    contactPhone: '+389 72 555 666',
    customerLabel: 'Elena Nikolova',
    userId: 13,
    shipFirstName: 'Elena',
    shipLastName: 'Nikolova',
    shipSettlement: 'Skopje',
    shipStreet: null,
    shipStreetNumber: null,
    shipBuildingNumber: null,
    shipBlockEntrance: null,
    shipApartment: null,
    items: [
      {
        variantId: 102,
        articleName: 'Skopje Corner Sofa',
        sku: 'SOFA-102',
        quantity: 1,
        finalUnitPrice: 42990,
        lineTotal: 42990,
        dimensions: '200×85×90',
        color: 'Beige',
        fabric: 'Linen',
      },
    ],
    history: [
      {
        id: 4,
        oldStatus: null,
        newStatus: STATUS.InProcess,
        note: null,
        createdAt: iso(daysAgo(5)),
      },
      {
        id: 5,
        oldStatus: STATUS.InProcess,
        newStatus: STATUS.Processed,
        note: null,
        createdAt: iso(daysAgo(4)),
      },
      {
        id: 6,
        oldStatus: STATUS.Processed,
        newStatus: STATUS.Completed,
        note: 'Picked up in store',
        createdAt: iso(daysAgo(3)),
      },
    ],
    allowedNextStatuses: [],
  },
  {
    id: 4,
    orderNumber: 'MB-10015',
    trackingToken: 'trk-mock-10015',
    status: STATUS.Canceled,
    paymentStatus: PAY.Failed,
    paymentMethod: PAY_METHOD.Card,
    deliveryMethod: DELIVERY.Delivery,
    subtotal: 18990,
    discountTotal: 0,
    deliveryFee: 350,
    total: 19340,
    vatRatePercent: 18,
    vatAmount: 2951,
    currency: 'MKD',
    createdAt: iso(daysAgo(8)),
    contactEmail: 'guest@example.com',
    contactPhone: '+389 75 777 888',
    customerLabel: 'Guest checkout',
    userId: null,
    shipFirstName: 'Ivana',
    shipLastName: 'Stojanova',
    shipSettlement: 'Ohrid',
    shipStreet: 'Keј Makedonija',
    shipStreetNumber: '7',
    shipBuildingNumber: null,
    shipBlockEntrance: null,
    shipApartment: null,
    items: [
      {
        variantId: 201,
        articleName: 'Ohrid Dining Table',
        sku: 'TBL-201',
        quantity: 1,
        finalUnitPrice: 18990,
        lineTotal: 18990,
        dimensions: '200×75×90',
        color: null,
        fabric: null,
      },
    ],
    history: [
      {
        id: 7,
        oldStatus: null,
        newStatus: STATUS.InProcess,
        note: null,
        createdAt: iso(daysAgo(8)),
      },
      {
        id: 8,
        oldStatus: STATUS.InProcess,
        newStatus: STATUS.Canceled,
        note: 'Payment failed',
        createdAt: iso(daysAgo(8)),
      },
    ],
    allowedNextStatuses: [],
  },
]

orders = orders.map((o) => ({ ...o, allowedNextStatuses: allowedNextStatuses(o) }))

let returns: AdminReturnDetail[] = [
  {
    id: 1,
    orderId: 3,
    orderNumber: 'MB-10022',
    orderItemId: 1,
    articleName: 'Skopje Corner Sofa',
    sku: 'SOFA-102',
    quantity: 1,
    reason: 'Fabric color looks different than on the website photos.',
    imgUrl: '/images/demo/product-corner-sofa-320.webp',
    status: RETURN.Pending,
    adminNote: null,
    createdAt: iso(daysAgo(1)),
    resolvedAt: null,
    userId: 13,
    customerEmail: 'elena.nikolova@example.com',
    customerName: 'Elena Nikolova',
  },
  {
    id: 2,
    orderId: 3,
    orderNumber: 'MB-10022',
    orderItemId: 1,
    articleName: 'Skopje Corner Sofa',
    sku: 'SOFA-102',
    quantity: 1,
    reason: 'Changed mind after delivery.',
    imgUrl: null,
    status: RETURN.Rejected,
    adminNote: 'Outside return policy window for change-of-mind.',
    createdAt: iso(daysAgo(12)),
    resolvedAt: iso(daysAgo(11)),
    userId: 13,
    customerEmail: 'elena.nikolova@example.com',
    customerName: 'Elena Nikolova',
  },
  {
    id: 3,
    orderId: 2,
    orderNumber: 'MB-10038',
    orderItemId: 1,
    articleName: 'Ohrid Dining Table',
    sku: 'TBL-201',
    quantity: 1,
    reason: 'Minor scratch on table top corner.',
    imgUrl: '/images/demo/product-dining-table-320.webp',
    status: RETURN.Approved,
    adminNote: 'Approved — replacement scheduled.',
    createdAt: iso(daysAgo(2)),
    resolvedAt: iso(daysAgo(1)),
    userId: 12,
    customerEmail: 'marko.trajkov@example.com',
    customerName: 'Marko Trajkov',
  },
]

let users: AdminUserListItem[] = [
  {
    id: 1,
    email: 'admin@mebel.local',
    firstName: 'Admin',
    lastName: 'User',
    phone: '+389 70 000 001',
    role: ROLE.Admin,
    emailVerified: true,
    isActive: true,
    isOrderingBlocked: false,
    createdAt: iso(daysAgo(120)),
  },
  {
    id: 11,
    email: 'ana.petrovska@example.com',
    firstName: 'Ana',
    lastName: 'Petrovska',
    phone: '+389 70 111 222',
    role: ROLE.Customer,
    emailVerified: true,
    isActive: true,
    isOrderingBlocked: false,
    createdAt: iso(daysAgo(40)),
  },
  {
    id: 12,
    email: 'marko.trajkov@example.com',
    firstName: 'Marko',
    lastName: 'Trajkov',
    phone: '+389 71 333 444',
    role: ROLE.Customer,
    emailVerified: true,
    isActive: true,
    isOrderingBlocked: false,
    createdAt: iso(daysAgo(55)),
  },
  {
    id: 13,
    email: 'elena.nikolova@example.com',
    firstName: 'Elena',
    lastName: 'Nikolova',
    phone: '+389 72 555 666',
    role: ROLE.Customer,
    emailVerified: true,
    isActive: true,
    isOrderingBlocked: false,
    createdAt: iso(daysAgo(70)),
  },
  {
    id: 14,
    email: 'blocked.user@example.com',
    firstName: 'Blocked',
    lastName: 'Customer',
    phone: null,
    role: ROLE.Customer,
    emailVerified: true,
    isActive: true,
    isOrderingBlocked: true,
    createdAt: iso(daysAgo(20)),
  },
  {
    id: 15,
    email: 'inactive.user@example.com',
    firstName: 'Inactive',
    lastName: 'Customer',
    phone: '+389 78 999 000',
    role: ROLE.Customer,
    emailVerified: false,
    isActive: false,
    isOrderingBlocked: false,
    createdAt: iso(daysAgo(10)),
  },
]

let settings: AdminSettings = {
  deliveryFee: '250',
  freeDeliveryThreshold: '5000',
  minimumOrderAmount: '0',
  vatRatePercent: '18',
  cancellationWindowMinutes: 60,
  returnWindowDays: 14,
  guestSessionDays: 30,
  paymentTimeoutMinutes: 30,
  allowDeletedSlugReuse: false,
  lowStockThreshold: 5,
  allowStorePickup: true,
  sellerCompanyName: 'Mebel DOO',
  sellerTaxNumber: 'MK4030123456789',
  sellerAddress: 'ul. Partizanski odredi 1, Skopje',
  storeAddress: 'ul. Partizanski odredi 1, Skopje',
  contactEmail: 'hello@mebel.local',
  contactPhone: '+389 70 000 000',
}

let settlements: AdminSettlement[] = [
  { id: 1, name: 'Skopje', municipality: 'Centar', isActive: true, deliveryFee: null },
  { id: 2, name: 'Bitola', municipality: 'Bitola', isActive: true, deliveryFee: 350 },
  { id: 3, name: 'Ohrid', municipality: 'Ohrid', isActive: true, deliveryFee: 400 },
  { id: 4, name: 'Prilep', municipality: 'Prilep', isActive: true, deliveryFee: 450 },
  { id: 5, name: 'Tetovo', municipality: 'Tetovo', isActive: true, deliveryFee: 300 },
  { id: 6, name: 'Kumanovo', municipality: 'Kumanovo', isActive: false, deliveryFee: 320 },
  { id: 7, name: 'Štip', municipality: 'Štip', isActive: true, deliveryFee: 480 },
  { id: 8, name: 'Veles', municipality: 'Veles', isActive: true, deliveryFee: 380 },
]

const lowStock: LowStockItem[] = [
  {
    variantId: 102,
    articleId: 1,
    articleName: 'Скопје аголна кауч',
    articleNameEn: 'Skopje Corner Sofa',
    sku: 'SOFA-102',
    stock: 2,
    stockState: { state: 'Low', stockLeft: 2 },
  },
  {
    variantId: 201,
    articleId: 2,
    articleName: 'Охрид трпезариска маса',
    articleNameEn: 'Ohrid Dining Table',
    sku: 'TBL-201',
    stock: 4,
    stockState: { state: 'Low', stockLeft: 4 },
  },
  {
    variantId: 101,
    articleId: 1,
    articleName: 'Скопје аголна кауч',
    articleNameEn: 'Skopje Corner Sofa',
    sku: 'SOFA-101',
    stock: 1,
    stockState: { state: 'Low', stockLeft: 1 },
  },
]

function dashboard(): DashboardSummary {
  const today = ymd(new Date())
  const todays = orders.filter((o) => o.createdAt.slice(0, 10) === today && o.status !== STATUS.Canceled)
  return {
    storeDate: today,
    ordersToday: todays.length || 1,
    revenueToday: todays.reduce((s, o) => s + o.total, 0) || 41641,
    lowStockCount: lowStock.length,
    lowStockPreview: lowStock.slice(0, 5),
  }
}

function analysis(fromDate?: string | null, toDate?: string | null): AnalysisSummary {
  const from = fromDate || ymd(daysAgo(29))
  const to = toDate || ymd(new Date())
  const inRange = orders.filter((o) => {
    const d = o.createdAt.slice(0, 10)
    return d >= from && d <= to
  })
  const active = inRange.filter((o) => o.status !== STATUS.Canceled)

  const revenueOverTime: AnalysisSummary['revenueOverTime'] = []
  {
    const start = new Date(`${from}T12:00:00`)
    const end = new Date(`${to}T12:00:00`)
    let i = 0
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1), i++) {
      const key = ymd(d)
      const dayOrders = active.filter((o) => o.createdAt.slice(0, 10) === key)
      revenueOverTime.push({
        date: key,
        revenue: dayOrders.reduce((s, o) => s + o.total, 0) || Math.round(8000 + Math.sin(i) * 4000 + i * 300),
        orders: dayOrders.length || (i % 3 === 0 ? 2 : 1),
      })
    }
  }

  const byStatus = [STATUS.InProcess, STATUS.Processed, STATUS.Completed, STATUS.Canceled].map((status) => ({
    status,
    count: inRange.filter((o) => o.status === status).length || (status === STATUS.Completed ? 3 : 1),
  }))

  return {
    fromDate: from,
    toDate: to,
    totalOrders: active.length || 8,
    totalRevenue: active.reduce((s, o) => s + o.total, 0) || 124000,
    totalUnitsSold: active.reduce((s, o) => s + o.items.reduce((n, i) => n + i.quantity, 0), 0) || 11,
    bestSellingArticles: [
      {
        articleId: 1,
        articleName: 'Скопје аголна кауч',
        articleNameEn: 'Skopje Corner Sofa',
        quantitySold: 6,
        revenue: 248000,
        thumbUrl: null,
      },
      {
        articleId: 2,
        articleName: 'Охрид трпезариска маса',
        articleNameEn: 'Ohrid Dining Table',
        quantitySold: 4,
        revenue: 75960,
        thumbUrl: null,
      },
    ],
    revenueOverTime,
    ordersByStatus: byStatus,
    lowStockItems: lowStock,
  }
}

function bodyOf(init: RequestInit): Record<string, unknown> {
  if (typeof init.body === 'string') {
    try {
      return JSON.parse(init.body) as Record<string, unknown>
    } catch {
      return {}
    }
  }
  return {}
}

function paginate<T>(items: T[], page: number, pageSize: number) {
  const p = Math.max(1, page)
  const size = Math.min(100, Math.max(1, pageSize))
  const start = (p - 1) * size
  return {
    items: items.slice(start, start + size),
    totalCount: items.length,
    page: p,
    pageSize: size,
  }
}

function withOrderMeta(order: AdminOrderDetail): AdminOrderDetail {
  return { ...order, allowedNextStatuses: allowedNextStatuses(order) }
}

export function tryMockAdminOps(
  path: string,
  method: string,
  url: URL,
  init: RequestInit = {},
): Response | null {
  if (path === '/api/admin/hangfire-session' && method === 'POST') {
    return json({ code: 'HangfireDisabled' }, 404)
  }

  if (path === '/api/admin/Analytics/dashboard' && method === 'GET') {
    return json(dashboard())
  }
  if (path === '/api/admin/Analytics' && method === 'GET') {
    return json(analysis(url.searchParams.get('fromDate'), url.searchParams.get('toDate')))
  }

  if (path === '/api/admin/Settings') {
    if (method === 'GET') return json(settings)
    if (method === 'PUT') {
      settings = { ...settings, ...(bodyOf(init) as Partial<AdminSettings>) }
      return json(settings)
    }
  }

  if (path === '/api/admin/Settlements' && method === 'GET') {
    let list = [...settlements]
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase()
    const isActive = url.searchParams.get('isActive')
    if (search) {
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(search) ||
          (s.municipality ?? '').toLowerCase().includes(search),
      )
    }
    const allCount = list.length
    const activeCount = list.filter((s) => s.isActive).length
    const inactiveCount = allCount - activeCount
    if (isActive === 'true') list = list.filter((s) => s.isActive)
    if (isActive === 'false') list = list.filter((s) => !s.isActive)
    list.sort((a, b) => a.name.localeCompare(b.name) || (a.municipality ?? '').localeCompare(b.municipality ?? ''))
    return json({ items: list, allCount, activeCount, inactiveCount })
  }
  if (path === '/api/admin/Settlements' && method === 'POST') {
    const body = bodyOf(init) as {
      name?: string
      municipality?: string | null
      deliveryFee?: string | null
      isActive?: boolean
    }
    const name = (body.name ?? '').trim()
    if (!name) return json({ code: 'ValidationError' }, 400)
    const municipality = body.municipality?.trim() || null
    const dup = settlements.some(
      (s) => s.name.toLowerCase() === name.toLowerCase() && (s.municipality ?? null) === municipality,
    )
    if (dup) return json({ code: 'NameAlreadyExists' }, 409)
    const fee =
      body.deliveryFee == null || body.deliveryFee === '' ? null : Number(body.deliveryFee)
    const created: AdminSettlement = {
      id: Math.max(0, ...settlements.map((s) => s.id)) + 1,
      name,
      municipality,
      isActive: body.isActive !== false,
      deliveryFee: Number.isFinite(fee as number) ? (fee as number) : null,
    }
    settlements = [created, ...settlements]
    return json(created, 201)
  }
  {
    const m = path.match(/^\/api\/admin\/Settlements\/(\d+)$/)
    if (m && method === 'PUT') {
      const id = Number(m[1])
      const body = bodyOf(init) as {
        name?: string
        municipality?: string | null
        isActive?: boolean
        deliveryFee?: string | null
      }
      const fee =
        body.deliveryFee == null || body.deliveryFee === ''
          ? null
          : Number(body.deliveryFee)
      const current = settlements.find((s) => s.id === id)
      if (!current) return json({ code: 'NotFound' }, 404)
      const name = body.name?.trim() ?? current.name
      const municipality =
        body.name != null
          ? body.municipality?.trim() || null
          : (current.municipality ?? null)
      if (body.name != null) {
        const dup = settlements.some(
          (s) =>
            s.id !== id &&
            s.name.toLowerCase() === name.toLowerCase() &&
            (s.municipality ?? null) === municipality,
        )
        if (dup) return json({ code: 'NameAlreadyExists' }, 409)
      }
      settlements = settlements.map((s) =>
        s.id === id
          ? {
              ...s,
              name,
              municipality,
              isActive: body.isActive ?? s.isActive,
              deliveryFee: Number.isFinite(fee as number) ? (fee as number) : null,
            }
          : s,
      )
      const found = settlements.find((s) => s.id === id)
      return found ? json(found) : json({ code: 'NotFound' }, 404)
    }
  }

  if (path === '/api/admin/Users' && method === 'GET') {
    let list = [...users]
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase()
    const role = url.searchParams.get('role')
    const isActive = url.searchParams.get('isActive')
    const isOrderingBlocked = url.searchParams.get('isOrderingBlocked')
    if (search) {
      list = list.filter(
        (u) =>
          u.email.toLowerCase().includes(search) ||
          u.firstName.toLowerCase().includes(search) ||
          u.lastName.toLowerCase().includes(search),
      )
    }
    if (role) list = list.filter((u) => String(u.role) === role)
    if (isActive === 'true') list = list.filter((u) => u.isActive)
    if (isActive === 'false') list = list.filter((u) => !u.isActive)
    if (isOrderingBlocked === 'true') list = list.filter((u) => u.isOrderingBlocked)
    if (isOrderingBlocked === 'false') list = list.filter((u) => !u.isOrderingBlocked)
    const page = Number(url.searchParams.get('page') || 1)
    const pageSize = Number(url.searchParams.get('pageSize') || 24)
    return json(paginate(list, page, pageSize))
  }
  {
    const active = path.match(/^\/api\/admin\/Users\/(\d+)\/active$/)
    if (active && method === 'POST') {
      const id = Number(active[1])
      // Mock admin is always id 1 — mirror API CannotModifySelf.
      if (id === 1) return json({ code: 'CannotModifySelf' }, 400)
      const body = bodyOf(init) as { isActive?: boolean }
      users = users.map((u) => (u.id === id ? { ...u, isActive: Boolean(body.isActive) } : u))
      const found = users.find((u) => u.id === id)
      return found ? json(found) : json({ code: 'NotFound' }, 404)
    }
    const block = path.match(/^\/api\/admin\/Users\/(\d+)\/ordering-block$/)
    if (block && method === 'POST') {
      const id = Number(block[1])
      if (id === 1) return json({ code: 'CannotModifySelf' }, 400)
      const body = bodyOf(init) as { isOrderingBlocked?: boolean }
      users = users.map((u) =>
        u.id === id ? { ...u, isOrderingBlocked: Boolean(body.isOrderingBlocked) } : u,
      )
      const found = users.find((u) => u.id === id)
      return found ? json(found) : json({ code: 'NotFound' }, 404)
    }
    const del = path.match(/^\/api\/admin\/Users\/(\d+)$/)
    if (del && method === 'DELETE') {
      const id = Number(del[1])
      if (id === 1) return json({ code: 'CannotModifySelf' }, 400)
      users = users.filter((u) => u.id !== id)
      return noContent()
    }
  }

  if (path === '/api/admin/Orders' && method === 'GET') {
    let list = [...orders]
    const status = url.searchParams.get('status')
    const paymentStatus = url.searchParams.get('paymentStatus')
    const deliveryMethod = url.searchParams.get('deliveryMethod')
    const fromDate = url.searchParams.get('fromDate')
    const toDate = url.searchParams.get('toDate')
    const customer = (url.searchParams.get('customer') ?? '').trim().toLowerCase()
    if (paymentStatus) list = list.filter((o) => String(o.paymentStatus) === paymentStatus)
    if (deliveryMethod) list = list.filter((o) => String(o.deliveryMethod) === deliveryMethod)
    if (fromDate) list = list.filter((o) => o.createdAt.slice(0, 10) >= fromDate)
    if (toDate) list = list.filter((o) => o.createdAt.slice(0, 10) <= toDate)
    if (customer) {
      list = list.filter(
        (o) =>
          (o.customerLabel ?? '').toLowerCase().includes(customer) ||
          (o.contactEmail ?? '').toLowerCase().includes(customer) ||
          o.orderNumber.toLowerCase().includes(customer),
      )
    }
    const allCount = list.length
    const inProcessCount = list.filter((o) => o.status === STATUS.InProcess).length
    const processedCount = list.filter((o) => o.status === STATUS.Processed).length
    const completedCount = list.filter((o) => o.status === STATUS.Completed).length
    const canceledCount = list.filter((o) => o.status === STATUS.Canceled).length
    if (status) list = list.filter((o) => String(o.status) === status)
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const page = Number(url.searchParams.get('page') || 1)
    const pageSize = Number(url.searchParams.get('pageSize') || 10)
    const paged = paginate(list, page, pageSize)
    return json({
      ...paged,
      allCount,
      inProcessCount,
      processedCount,
      completedCount,
      canceledCount,
      items: paged.items.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        paymentStatus: o.paymentStatus,
        paymentMethod: o.paymentMethod,
        deliveryMethod: o.deliveryMethod,
        total: o.total,
        currency: o.currency,
        createdAt: o.createdAt,
        customerLabel: o.customerLabel,
        contactEmail: o.contactEmail,
        itemCount: o.items.reduce((n, i) => n + i.quantity, 0),
      })),
    })
  }
  {
    const detail = path.match(/^\/api\/admin\/Orders\/(\d+)$/)
    if (detail && method === 'GET') {
      const found = orders.find((o) => o.id === Number(detail[1]))
      return found ? json(withOrderMeta(found)) : json({ code: 'OrderNotFound' }, 404)
    }
    const statusPath = path.match(/^\/api\/admin\/Orders\/(\d+)\/status$/)
    if (statusPath && method === 'POST') {
      const id = Number(statusPath[1])
      const body = bodyOf(init) as { newStatus?: number; note?: string | null }
      const current = orders.find((o) => o.id === id)
      if (!current) return json({ code: 'OrderNotFound' }, 404)
      const nextStatus = Number(body.newStatus)
      if (!allowedNextStatuses(current).includes(nextStatus)) {
        return json({ code: 'InvalidStatusTransition' }, 400)
      }
      const updated = withOrderMeta({
        ...current,
        status: nextStatus,
        history: [
          ...current.history,
          {
            id: (histSeq += 1),
            oldStatus: current.status,
            newStatus: nextStatus,
            note: body.note ?? null,
            createdAt: iso(new Date()),
          },
        ],
      })
      orders = orders.map((o) => (o.id === id ? updated : o))
      return json(updated)
    }
  }

  if (path === '/api/admin/ReturnRequests' && method === 'GET') {
    let list = [...returns]
    const status = url.searchParams.get('status')
    const fromDate = url.searchParams.get('fromDate')
    const toDate = url.searchParams.get('toDate')
    const customer = (url.searchParams.get('customer') ?? '').trim().toLowerCase()
    if (fromDate) list = list.filter((r) => r.createdAt.slice(0, 10) >= fromDate)
    if (toDate) list = list.filter((r) => r.createdAt.slice(0, 10) <= toDate)
    if (customer) {
      list = list.filter(
        (r) =>
          r.customerEmail.toLowerCase().includes(customer) ||
          (r.customerName ?? '').toLowerCase().includes(customer) ||
          r.orderNumber.toLowerCase().includes(customer),
      )
    }
    const allCount = list.length
    const pendingCount = list.filter((r) => r.status === RETURN.Pending).length
    const approvedCount = list.filter((r) => r.status === RETURN.Approved).length
    const rejectedCount = list.filter((r) => r.status === RETURN.Rejected).length
    const completedCount = list.filter((r) => r.status === RETURN.Completed).length
    if (status) list = list.filter((r) => String(r.status) === status)
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const page = Number(url.searchParams.get('page') || 1)
    const pageSize = Number(url.searchParams.get('pageSize') || 10)
    const paged = paginate(list, page, pageSize)
    return json({
      ...paged,
      allCount,
      pendingCount,
      approvedCount,
      rejectedCount,
      completedCount,
      items: paged.items.map((r) => ({
        id: r.id,
        orderNumber: r.orderNumber,
        customerEmail: r.customerEmail,
        articleName: r.articleName,
        quantity: r.quantity,
        status: r.status,
        createdAt: r.createdAt,
      })),
    })
  }
  {
    const detail = path.match(/^\/api\/admin\/ReturnRequests\/(\d+)$/)
    if (detail && method === 'GET') {
      const found = returns.find((r) => r.id === Number(detail[1]))
      return found ? json(found) : json({ code: 'NotFound' }, 404)
    }
    const statusPath = path.match(/^\/api\/admin\/ReturnRequests\/(\d+)\/status$/)
    if (statusPath && method === 'POST') {
      const id = Number(statusPath[1])
      const body = bodyOf(init) as { status?: number; adminNote?: string | null }
      const current = returns.find((r) => r.id === id)
      if (!current) return json({ code: 'NotFound' }, 404)
      const nextStatus = Number(body.status)
      const updated: AdminReturnDetail = {
        ...current,
        status: nextStatus,
        adminNote: body.adminNote ?? current.adminNote,
        resolvedAt:
          nextStatus === RETURN.Pending ? null : current.resolvedAt ?? iso(new Date()),
      }
      returns = returns.map((r) => (r.id === id ? updated : r))
      return json(updated)
    }
  }

  return null
}
