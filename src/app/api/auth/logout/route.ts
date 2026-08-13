import { NextResponse } from 'next/server'
import { ok, withErrorHandler } from '@/lib/api'
import { clearAuthCookie } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// POST /api/auth/logout
export const POST = withErrorHandler(async () => {
  const res = NextResponse.json({ ok: true, data: { message: 'Logged out' } })
  res.headers.set('Set-Cookie', clearAuthCookie())
  return res
})
