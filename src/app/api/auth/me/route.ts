import { NextRequest } from 'next/server'
import { ok, withErrorHandler } from '@/lib/api'
import { getAuthUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// GET /api/auth/me — returns current user or null
export const GET = withErrorHandler(async (req: NextRequest) => {
  const user = getAuthUser(req)
  return ok({ authenticated: !!user, email: user?.email ?? null })
})
