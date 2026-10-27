// Mock-mode stand-in for auth, profile, addresses, My Orders, tracking and returns, so the
// account pages can be demoed without the API. Any email + password logs in as the demo
// customer. Only used when VITE_USE_MOCK=true; the real rules live on the server.
import {
  MOCK_CANCEL_WINDOW_MS,
  MOCK_SETTLEMENTS,
  canCancel,
  json,
  nextId,
  noContent,
  ownerOf,
  readState,
  writeState,
  type MockOrder,
} from './mockStore'

function bodyOf(init: RequestInit): Record<string, unknown> {
  return typeof init.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {}
}

function orderDetail(o: MockOrder) {
  const open = canCancel(o)
  return {
    ...o,
    canCancel: open,
    cancelDeadlineUtc: open ? new Date(Date.parse(o.createdAt) + MOCK_CANCEL_WINDOW_MS).toISOString() : null,
  }
}

function cancel(o: MockOrder): Response {
  if (!canCancel(o)) return json({ code: 'CancellationWindowPassed' }, 409)
  o.history.push({ id: Date.now(), oldStatus: o.status, newStatus: 4, note: null, createdAt: new Date().toISOString() })
  o.status = 4
  return json(orderDetail(o))
}

function auth(path: string, method: string, init: RequestInit): Response | null {
  const state = readState()
  if (method !== 'POST') return null
  if (path === '/api/auth/login') {
    const { email } = bodyOf(init) as { email?: string }
    state.user = {
      id: 7,
      email: email || 'ana.petrovska@example.test',
      firstName: 'Ana',
      lastName: 'Petrovska',
      // Demo shortcut: an email containing "admin" signs in as the admin (opens /admin in mock mode).
      role: (email ?? '').toLowerCase().includes('admin') ? 'Admin' : 'Customer',
      preferredLanguage: localStorage.getItem('mebel_lang') ?? 'en',
      emailVerified: true,
      phone: '+38970123456',
    }
    writeState(state)
    return json({ accessToken: 'mock-access-token', user: state.user })
  }
  if (path === '/api/auth/refresh') {
    return state.user ? json({ accessToken: 'mock-access-token', user: state.user }) : json({ code: 'Unauthorized' }, 401)
  }
  if (path === '/api/auth/logout') {
    state.user = null
    writeState(state)
    return noContent()
  }
  if (path.startsWith('/api/auth/')) return noContent()
  return null
}

function profile(path: string, method: string, init: RequestInit): Response | null {
  const state = readState()
  const user = state.user
  if (!user) return null
  if (path === '/api/profile' && method === 'GET') {
    return json({ email: user.email, firstName: user.firstName, lastName: user.lastName, phone: user.phone, preferredLanguage: user.preferredLanguage })
  }
  if (path === '/api/profile' && method === 'PUT') {
    const b = bodyOf(init) as { firstName: string; lastName: string; phone: string | null; phoneCountryPrefix: string; preferredLanguage: string }
    Object.assign(user, {
      firstName: b.firstName,
      lastName: b.lastName,
      phone: b.phone ? `${b.phoneCountryPrefix}${b.phone.replace(/\D/g, '')}` : '',
      preferredLanguage: b.preferredLanguage,
    })
    writeState(state)
    return json(user)
  }
  if (path === '/api/profile/change-password') return noContent()
  if (path === '/api/addresses' && method === 'GET') return json(state.addresses)
  if (path === '/api/addresses' && method === 'POST') {
    const b = bodyOf(init) as { settlementId: number; street: string | null; streetNumber: string | null; isDefault: boolean }
    const created = {
      id: nextId(state),
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      settlementId: b.settlementId,
      settlementName: MOCK_SETTLEMENTS.find((s) => s.id === b.settlementId)?.name ?? '',
      street: b.street,
      streetNumber: b.streetNumber,
      isDefault: b.isDefault || state.addresses.length === 0,
    }
    if (created.isDefault) state.addresses.forEach((a) => (a.isDefault = false))
    state.addresses.push(created)
    writeState(state)
    return json(created, 201)
  }
  const del = path.match(/^\/api\/addresses\/(\d+)$/)
  if (del && method === 'DELETE') {
    state.addresses = state.addresses.filter((a) => a.id !== Number(del[1]))
    writeState(state)
    return noContent()
  }
  return null
}

function orders(path: string, method: string, init: RequestInit): Response | null {
  const state = readState()
  const owner = ownerOf(init)
  const mine = state.orders.filter((o) => o.owner === owner)

  if (path === '/api/orders' && method === 'GET') {
    return json(
      [...mine]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .map((o) => ({ ...orderDetail(o), itemCount: o.items.reduce((n, i) => n + i.quantity, 0) })),
    )
  }
  const track = path.match(/^\/api\/orders\/track\/([^/]+)(\/cancel)?$/)
  if (track) {
    const o = state.orders.find((x) => x.trackingToken === decodeURIComponent(track[1]))
    if (!o) return json({ code: 'OrderNotFound' }, 404)
    if (!track[2]) return json(orderDetail(o))
    const res = cancel(o)
    writeState(state)
    return res
  }
  const byId = path.match(/^\/api\/orders\/(\d+)(\/cancel)?$/)
  if (byId) {
    const o = mine.find((x) => x.id === Number(byId[1]))
    if (!o) return json({ code: 'OrderNotFound' }, 404)
    if (!byId[2]) return json(orderDetail(o))
    const res = cancel(o)
    writeState(state)
    return res
  }
  return null
}

function returns(path: string, method: string, init: RequestInit): Response | null {
  const state = readState()
  if (!state.user) return null
  if (path === '/api/return-requests/eligible-items') {
    const items = state.orders
      .filter((o) => o.owner === 'customer' && o.status === 3)
      .flatMap((o) =>
        o.items.map((item, i) => {
          const orderItemId = o.id * 100 + i
          const requested = state.returns.filter((r) => r.orderItemId === orderItemId && r.status !== 3).reduce((n, r) => n + r.quantity, 0)
          return {
            orderItemId,
            orderId: o.id,
            orderNumber: o.orderNumber,
            orderCompletedAt: o.history[o.history.length - 1]?.createdAt ?? o.createdAt,
            articleName: item.articleName,
            articleNameEn: item.articleName,
            sku: item.sku,
            colorMk: null,
            colorEn: null,
            orderedQuantity: item.quantity,
            alreadyRequestedQuantity: requested,
            availableQuantity: item.quantity - requested,
          }
        }),
      )
      .filter((i) => i.availableQuantity > 0)
    return json(items)
  }
  if (path === '/api/return-requests' && method === 'GET') return json(state.returns)
  if (path === '/api/return-requests' && method === 'POST' && init.body instanceof FormData) {
    const orderItemId = Number(init.body.get('orderItemId'))
    const order = state.orders.find((o) => o.id === Math.floor(orderItemId / 100))
    const item = order?.items[orderItemId % 100]
    if (!order || !item) return json({ code: 'ReturnNotEligible' }, 400)
    const created = {
      id: nextId(state),
      orderId: order.id,
      orderNumber: order.orderNumber,
      orderItemId,
      articleName: item.articleName,
      quantity: Number(init.body.get('quantity')),
      reason: String(init.body.get('reason') ?? ''),
      imgUrl: null,
      status: 1,
      adminNote: null,
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    }
    state.returns.unshift(created)
    writeState(state)
    return json(created, 201)
  }
  return null
}

export function tryMockAccount(path: string, method: string, init: RequestInit): Response | null {
  if (path.startsWith('/api/auth/')) return auth(path, method, init)
  if (path.startsWith('/api/profile') || path.startsWith('/api/addresses')) return profile(path, method, init)
  if (path.startsWith('/api/orders')) return orders(path, method, init)
  if (path.startsWith('/api/return-requests')) return returns(path, method, init)
  return null
}
