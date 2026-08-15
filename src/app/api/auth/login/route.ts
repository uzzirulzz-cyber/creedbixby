import { NextRequest, NextResponse } from 'next/server'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'
import { checkCredentials, createAuthToken, setAuthCookie, getAuthEmail } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// POST /api/auth/login { email, password }
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<{ email?: string; password?: string }>(req)
  const email = String(body.email ?? '').trim()
  const password = String(body.password ?? '')

  if (!email || !password) {
    return err('Email and password are required', 422)
  }

  if (!checkCredentials(email, password)) {
    return err('Invalid email or password', 401)
  }

  const token = createAuthToken(email)
  const res = NextResponse.json({ ok: true, data: { email, message: 'Login successful' } })
  res.headers.set('Set-Cookie', setAuthCookie(token))
  return res
})

// GET /api/auth/login — returns the expected email (for login form placeholder)
export const GET = withErrorHandler(async () => {
  return ok({ email: getAuthEmail(), message: 'Enter your credentials to access Creed CRM' })
})
