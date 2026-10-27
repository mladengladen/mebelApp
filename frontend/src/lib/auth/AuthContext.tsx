import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { apiFetch } from '../api/client'

/** Local hint that a refresh cookie may exist (cookie itself is HttpOnly). */
const SESSION_HINT_KEY = 'mebel_session'

export type AuthUser = {
  id: number
  email: string
  firstName: string
  lastName: string
  role: string
  preferredLanguage: string
  emailVerified: boolean
}

type AuthContextValue = {
  user: AuthUser | null
  accessToken: string | null
  bootstrapping: boolean
  login: (email: string, password: string) => Promise<void>
  register: (payload: {
    firstName: string
    lastName: string
    email: string
    password: string
    preferredLanguage?: string
  }) => Promise<void>
  logout: () => Promise<void>
  refresh: () => Promise<string | null>
  setSession: (accessToken: string, user: AuthUser) => void
  authFetch: (input: string, init?: RequestInit) => Promise<Response>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function mapUser(raw: Record<string, unknown>): AuthUser {
  return {
    id: Number(raw.id),
    email: String(raw.email),
    firstName: String(raw.firstName),
    lastName: String(raw.lastName),
    role: String(raw.role),
    preferredLanguage: String(raw.preferredLanguage),
    emailVerified: Boolean(raw.emailVerified),
  }
}

function hasSessionHint(): boolean {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === '1'
  } catch {
    return false
  }
}

function setSessionHint(on: boolean) {
  try {
    if (on) localStorage.setItem(SESSION_HINT_KEY, '1')
    else localStorage.removeItem(SESSION_HINT_KEY)
  } catch {
    /* ignore quota / private mode */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [bootstrapping, setBootstrapping] = useState(true)
  const tokenRef = useRef<string | null>(null)
  const refreshPromise = useRef<Promise<string | null> | null>(null)

  const setSession = useCallback((token: string, nextUser: AuthUser) => {
    tokenRef.current = token
    setAccessToken(token)
    setUser(nextUser)
    setSessionHint(true)
  }, [])

  const clearSession = useCallback(() => {
    tokenRef.current = null
    setAccessToken(null)
    setUser(null)
    setSessionHint(false)
  }, [])

  const refresh = useCallback(async () => {
    if (refreshPromise.current) {
      return refreshPromise.current
    }
    refreshPromise.current = (async () => {
      try {
        const res = await apiFetch('/api/auth/refresh', { method: 'POST' })
        if (!res.ok) {
          // Anonymous / expired cookie — silent; no user-facing error on public pages.
          clearSession()
          return null
        }
        const data = (await res.json()) as { accessToken: string; user: Record<string, unknown> }
        setSession(data.accessToken, mapUser(data.user))
        return data.accessToken
      } catch {
        clearSession()
        return null
      } finally {
        refreshPromise.current = null
      }
    })()
    return refreshPromise.current
  }, [clearSession, setSession])

  const authFetch = useCallback(
    async (input: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers)
      const token = tokenRef.current
      if (token) {
        headers.set('Authorization', `Bearer ${token}`)
      }
      let res = await apiFetch(input, { ...init, headers })
      // Only attempt refresh when we already had (or expect) a session — never for anonymous probes.
      const mayRefresh =
        Boolean(tokenRef.current || hasSessionHint()) &&
        !input.includes('/api/auth/refresh') &&
        !input.includes('/api/auth/login')
      if (res.status === 401 && mayRefresh) {
        const next = await refresh()
        if (next) {
          headers.set('Authorization', `Bearer ${next}`)
          res = await apiFetch(input, { ...init, headers })
        }
      }
      return res
    },
    [refresh],
  )

  useEffect(() => {
    void (async () => {
      // Do not hit /api/auth/refresh on every public page load when logged out
      // (avoids BusinessException → VS debugger break → broken verify-email).
      if (hasSessionHint()) {
        await refresh()
      }
      setBootstrapping(false)
    })()
  }, [refresh])

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw Object.assign(new Error(err.message ?? 'Login failed'), { code: err.code, status: res.status })
      }
      const data = (await res.json()) as { accessToken: string; user: Record<string, unknown> }
      setSession(data.accessToken, mapUser(data.user))
    },
    [setSession],
  )

  const register = useCallback(
    async (payload: {
      firstName: string
      lastName: string
      email: string
      password: string
      preferredLanguage?: string
    }) => {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw Object.assign(new Error(err.message ?? 'Register failed'), { code: err.code, status: res.status })
      }
    },
    [],
  )

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' })
    } finally {
      clearSession()
    }
  }, [clearSession])

  const value = useMemo(
    () => ({ user, accessToken, bootstrapping, login, register, logout, refresh, setSession, authFetch }),
    [user, accessToken, bootstrapping, login, register, logout, refresh, setSession, authFetch],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
