import { mockShop } from './mockShop'

const CSRF_HEADER = 'X-Requested-With'
const CSRF_VALUE = 'mebel-web'

export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  if (init.method && init.method.toUpperCase() !== 'GET') {
    headers.set(CSRF_HEADER, CSRF_VALUE)
  }
  headers.set('Accept', 'application/json')
  const lang = localStorage.getItem('mebel_lang') ?? import.meta.env.VITE_DEFAULT_LANGUAGE ?? 'en'
  headers.set('Accept-Language', lang)

  if (import.meta.env.VITE_USE_MOCK === 'true') {
    const mocked = mockShop(input, lang.startsWith('mk') ? 'mk' : 'en', init.method, init.body)
    if (mocked) return mocked
  }

  return fetch(input, {
    ...init,
    headers,
    credentials: 'include',
  })
}
