import { tryMockApi } from './mockCatalog'

const CSRF_HEADER = 'X-Requested-With'
const CSRF_VALUE = 'mebel-web'

export const useMockApi = import.meta.env.VITE_USE_MOCK === 'true'

export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  if (useMockApi) {
    const mocked = tryMockApi(input, init)
    if (mocked) return mocked
  }

  const headers = new Headers(init.headers)
  if (init.method && init.method.toUpperCase() !== 'GET') {
    headers.set(CSRF_HEADER, CSRF_VALUE)
  }
  headers.set('Accept', 'application/json')
  headers.set('Accept-Language', localStorage.getItem('mebel_lang') ?? 'en')

  return fetch(input, {
    ...init,
    headers,
    credentials: 'include',
  })
}
