// JSON-safe Prisma serializer — converts Date objects + JSON string fields.

export function toJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function parseJsonField<T = Record<string, unknown>>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

// Strip Prisma nested objects down to a Pick — useful for relation shape mapping.
export function pickUser(u: { id: string; name: string | null; email: string } | null) {
  return u ? { id: u.id, name: u.name, email: u.email } : null
}
