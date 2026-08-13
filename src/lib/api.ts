// Unified response helper — every API route returns NextResponse.json(wrap(data)).
import { NextResponse } from 'next/server'

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data }, init)
}

export function err(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status })
}

export function notFound(message = 'Not found') {
  return NextResponse.json({ ok: false, error: message }, { status: 404 })
}

export async function parseBody<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T
  } catch {
    throw new Error('Invalid JSON body')
  }
}

// Wrap an async route handler with try/catch + audit logging.
export function withErrorHandler<TArgs extends unknown[]>(
  fn: (...args: TArgs) => Promise<Response>
): (...args: TArgs) => Promise<Response> {
  return async (...args) => {
    try {
      return await fn(...args)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Internal server error'
      console.error('[api error]', e)
      return err(msg, 500)
    }
  }
}
