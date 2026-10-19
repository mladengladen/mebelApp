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
  }, [])

  const clearSession = useCallback(() => {
    tokenRef.current = null
    setAccessToken(null)
    setUser(null)
  }, [])

  const refresh = useCallback(async () => {
    if (refreshPromise.current) {
      return refreshPromise.current
    }
    refreshPromise.current = (async () => {
      try {
        const res = await apiFetch('/api/auth/refresh', { method: 'POST' })
        if (!res.ok) {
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
      if (res.status === 401 && !input.includes('/api/auth/refresh') && !input.includes('/api/auth/login')) {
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
      await refresh()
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
    await apiFetch('/api/auth/logout', { method: 'POST' })
    clearSession()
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
