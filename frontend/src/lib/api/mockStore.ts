// Mock-mode demo state (orders, addresses, returns, the demo customer session), kept in
// sessionStorage so a demo survives page reloads. Only used when VITE_USE_MOCK=true.

export type MockOwner = 'customer' | 'guest'

export type MockOrder = {
  id: number
  owner: MockOwner
  orderNumber: string
  trackingToken: string
  status: number
  paymentStatus: number
  paymentMethod: number
  deliveryMethod: number
  subtotal: number
  discountTotal: number
  deliveryFee: number
  total: number
  vatRatePercent: number
  vatAmount: number
  currency: string
  createdAt: string
  contactEmail: string | null
  contactPhone: string | null
  shipFirstName: string | null
  shipLastName: string | null
  shipSettlement: string | null
  shipStreet: string | null
  shipStreetNumber: string | null
  shipBuildingNumber: string | null
  shipBlockEntrance: string | null
  shipApartment: string | null
  items: {
    variantId: number
    articleName: string
    sku: string
    fabricName?: string | null
    material?: string | null
    fabric?: string | null
    color?: string | null
    dimensions?: string | null
    quantity: number
    finalUnitPrice: number
    lineTotal: number
  }[]
  history: { id: number; oldStatus: number | null; newStatus: number; note: string | null; createdAt: string }[]
}

export type MockAddress = {
  id: number
  firstName: string
  lastName: string
  phone: string
  settlementId: number
  settlementName: string
  street: string | null
  streetNumber: string | null
  isDefault: boolean
}

export type MockReturn = {
  id: number
  orderId: number
  orderNumber: string
  orderItemId: number
  articleName: string
  quantity: number
  reason: string
  imgUrl: string | null
  status: number
  adminNote: string | null
  createdAt: string
  resolvedAt: string | null
}

export type MockUser = {
  id: number
  email: string
  firstName: string
  lastName: string
  role: string
  preferredLanguage: string
  emailVerified: boolean
  phone: string
}

type State = { orders: MockOrder[]; addresses: MockAddress[]; returns: MockReturn[]; user: MockUser | null; nextId: number }

const KEY = 'mebel_mock_state'
const DAY = 24 * 60 * 60 * 1000
export const MOCK_CANCEL_WINDOW_MS = 30 * 60 * 1000

export const MOCK_SETTLEMENTS = [
  { id: 1, name: 'Скопје' },
  { id: 2, name: 'Битола' },
  { id: 3, name: 'Охрид' },
  { id: 4, name: 'Прилеп' },
  { id: 5, name: 'Тетово' },
]

const iso = (msAgo: number) => new Date(Date.now() - msAgo).toISOString()
const dateKey = (msAgo: number) => iso(msAgo).slice(0, 10)

function sampleOrder(id: number, status: number, daysAgo: number, items: MockOrder['items']): MockOrder {
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0)
  const created = daysAgo * DAY
  const history: MockOrder['history'] = [{ id: id * 10, oldStatus: null, newStatus: 1, note: null, createdAt: iso(created) }]
  if (status >= 2) history.push({ id: id * 10 + 1, oldStatus: 1, newStatus: 2, note: null, createdAt: iso(created - DAY / 2) })
  if (status === 3) history.push({ id: id * 10 + 2, oldStatus: 2, newStatus: 3, note: null, createdAt: iso(created - 2 * DAY) })
  return {
    id,
    owner: 'customer',
    orderNumber: `${dateKey(created)}-1`,
    trackingToken: `mock-${id}`,
    status,
    paymentStatus: status === 3 ? 2 : 1,
    paymentMethod: 2,
    deliveryMethod: 2,
    subtotal,
    discountTotal: 0,
    deliveryFee: 0,
    total: subtotal,
    vatRatePercent: 0,
    vatAmount: 0,
    currency: 'MKD',
    createdAt: iso(created),
    contactEmail: 'ana.petrovska@example.test',
    contactPhone: '+38970123456',
    shipFirstName: 'Ana',
    shipLastName: 'Petrovska',
    shipSettlement: 'Скопје',
    shipStreet: 'Партизанска',
    shipStreetNumber: '12',
    shipBuildingNumber: null,
    shipBlockEntrance: null,
    shipApartment: '4',
    items,
    history,
  }
}

function seed(): State {
  return {
    orders: [
      sampleOrder(901, 3, 12, [{ variantId: 401, articleName: 'Prilep Lounge Chair', sku: 'CHR-PRL-COG', quantity: 1, finalUnitPrice: 10990, lineTotal: 10990 }]),
      sampleOrder(902, 2, 2, [
        { variantId: 201, articleName: 'Ohrid Dining Table', sku: 'TBL-OHR-200', quantity: 1, finalUnitPrice: 18990, lineTotal: 18990 },
        { variantId: 301, articleName: 'Bitola Chair', sku: 'CHR-BTL-GRAY', quantity: 4, finalUnitPrice: 4990, lineTotal: 19960 },
      ]),
    ],
    addresses: [
      { id: 1, firstName: 'Ana', lastName: 'Petrovska', phone: '+38970123456', settlementId: 1, settlementName: 'Скопје', street: 'Партизанска', streetNumber: '12', isDefault: true },
    ],
    returns: [],
    user: null,
    nextId: 1000,
  }
}

export function readState(): State {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as State
  } catch {
    /* fall through to a fresh seed */
  }
  return seed()
}

export function writeState(state: State) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* private mode: the demo just does not survive reloads */
  }
}

export function nextId(state: State): number {
  state.nextId += 1
  return state.nextId
}

export function canCancel(order: MockOrder): boolean {
  return order.status === 1 && Date.now() - Date.parse(order.createdAt) < MOCK_CANCEL_WINDOW_MS
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

export function noContent(): Response {
  return new Response(null, { status: 204 })
}

export function ownerOf(init: RequestInit): MockOwner {
  return new Headers(init.headers).has('Authorization') ? 'customer' : 'guest'
}
