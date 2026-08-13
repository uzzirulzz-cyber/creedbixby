// Simple cookie-based auth using HMAC-signed tokens.
// No external deps — uses Node.js crypto.
import crypto from 'node:crypto'

// Credentials — read from env vars, fall back to defaults
const AUTH_EMAIL = process.env.AUTH_EMAIL || 'trade@trading.com'
const AUTH_PASSWORD = process.env.AUTH_PASSWORD || 'trade123'

// Secret for signing tokens — derive from env or use a stable default
const AUTH_SECRET = process.env.AUTH_SECRET || process.env.VECTORENGINE_API_KEY || 'creed-crm-default-secret-2024'

const COOKIE_NAME = 'creed_auth'
const TOKEN_TTL = 7 * 24 * 60 * 60 * 1000 // 7 days

interface AuthToken {
  email: string
  exp: number
  sig: string
}

function sign(payload: string): string {
  return crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('hex')
}

export function createAuthToken(email: string): string {
  const exp = Date.now() + TOKEN_TTL
  const payload = `${email}:${exp}`
  const sig = sign(payload)
  const token = Buffer.from(JSON.stringify({ email, exp, sig })).toString('base64url')
  return token
}

export function verifyAuthToken(token: string | null | undefined): { email: string } | null {
  if (!token) return null
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64url').toString()) as AuthToken
    if (!decoded.email || !decoded.exp || !decoded.sig) return null
    if (Date.now() > decoded.exp) return null
    // Verify signature
    const expectedSig = sign(`${decoded.email}:${decoded.exp}`)
    if (decoded.sig !== expectedSig) return null
    return { email: decoded.email }
  } catch {
    return null
  }
}

export function checkCredentials(email: string, password: string): boolean {
  return email.trim().toLowerCase() === AUTH_EMAIL.toLowerCase() && password === AUTH_PASSWORD
}

export function getAuthEmail(): string {
  return AUTH_EMAIL
}

export const AUTH_COOKIE_NAME = COOKIE_NAME

export function getAuthUser(request: Request): { email: string } | null {
  const cookies = request.headers.get('cookie') || ''
  const token = parseCookie(cookies, COOKIE_NAME)
  return verifyAuthToken(token)
}

function parseCookie(cookieHeader: string, name: string): string | null {
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))
  return match ? match[1] : null
}

export function setAuthCookie(token: string): string {
  const flags = [
    `${COOKIE_NAME}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${TOKEN_TTL / 1000}`,
  ]
  if (process.env.NODE_ENV === 'production') {
    flags.push('Secure')
  }
  return flags.join('; ')
}

export function clearAuthCookie(): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
}
