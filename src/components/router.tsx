'use client'
// Single-page-app-style view router. The home page renders one of these views.
import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'

export type ViewId =
  | 'dashboard'
  | 'leads'
  | 'lead-generator'
  | 'pipeline'
  | 'forecast'
  | 'contacts'
  | 'companies'
  | 'campaigns'
  | 'followups'
  | 'templates'
  | 'analytics'
  | 'calendar'
  | 'emails'
  | 'payments'
  | 'integrations'
  | 'webhooks'
  | 'audit'
  | 'users'
  | 'import'
  | 'export'
  | 'settings'
  | 'ai'

interface RouterCtx {
  view: ViewId
  params: Record<string, unknown>
  navigate: (view: ViewId, params?: Record<string, unknown>) => void
}

const Ctx = createContext<RouterCtx | null>(null)

export function ViewRouterProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<ViewId>('dashboard')
  const [params, setParams] = useState<Record<string, unknown>>({})
  const navigate = useCallback((v: ViewId, p: Record<string, unknown> = {}) => {
    setView(v)
    setParams(p)
  }, [])
  return <Ctx.Provider value={{ view, params, navigate }}>{children}</Ctx.Provider>
}

export function useRouter() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useRouter must be used inside ViewRouterProvider')
  return ctx
}
