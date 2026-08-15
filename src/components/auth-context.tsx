'use client'
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import { api } from '@/lib/api-client'

interface AuthState {
  authenticated: boolean
  email: string | null
  loading: boolean
}

interface AuthCtx extends AuthState {
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ authenticated: false, email: null, loading: true })

  const refresh = useCallback(async () => {
    try {
      const res = await api<{ authenticated: boolean; email: string | null }>('/api/auth/me')
      setState({ authenticated: res.authenticated, email: res.email, loading: false })
    } catch {
      setState({ authenticated: false, email: null, loading: false })
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    try {
      await api<{ email: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      await refresh()
      return { ok: true }
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Login failed' }
    }
  }, [refresh])

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' })
    } catch {
      // ignore
    }
    setState({ authenticated: false, email: null, loading: false })
  }, [refresh])

  useEffect(() => {
    refresh()
  }, [refresh])

  return (
    <Ctx.Provider value={{ ...state, login, logout, refresh }}>
      {children}
    </Ctx.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
