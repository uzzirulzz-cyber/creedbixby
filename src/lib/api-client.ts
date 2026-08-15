'use client'
// Tiny typed fetch wrapper used by all views.

export async function api<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    cache: 'no-store',
  })
  const json = (await res.json()) as { ok: boolean; data?: T; error?: string }
  if (!json.ok) throw new Error(json.error ?? `Request failed: ${res.status}`)
  return json.data as T
}

export async function apiRaw(path: string, init?: RequestInit) {
  const res = await fetch(path, { ...init, cache: 'no-store' })
  return res.json()
}
