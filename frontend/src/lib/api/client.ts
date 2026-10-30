const CSRF_HEADER = 'X-Requested-With'
const CSRF_VALUE = 'mebel-web'

export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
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
