// Demo "session" — a single demo workspace owned by pbdigi@outlook.com.
// On first API hit, ensures the demo user + integrations exist.
import { db, ensureDbReady } from '@/lib/db'

export const DEMO_USER = {
  email: 'pbdigi@outlook.com',
  name: 'Bixx Demo',
  role: 'owner' as const,
  title: 'Founder',
  phone: '+92 300 1234567',
  timezone: 'Asia/Karachi',
}

export async function getCurrentUser() {
  const client = await ensureDbReady()
  let user = await client.user.findUnique({ where: { email: DEMO_USER.email } })
  if (!user) {
    user = await client.user.create({ data: DEMO_USER })
    await seedIntegrations()
  }
  return user
}

export async function getCurrentUserId(): Promise<string> {
  const u = await getCurrentUser()
  return u.id
}

export async function seedIntegrations() {
  const client = await ensureDbReady()
  const providers = ['openai', 'telegram', 'resend', 'stripe', 'google', 'twilio', 'slack', 'mastodon', 'bluesky', 'hubspot', 'zapier']
  for (const p of providers) {
    const existing = await client.integration.findUnique({ where: { provider: p } })
    if (!existing) {
      await client.integration.create({
        data: {
          provider: p,
          status: p === 'openai' ? 'connected' : 'disconnected',
          config: JSON.stringify(p === 'openai' ? { model: 'glm-4.6' } : {}),
        },
      })
    }
  }
}

export async function audit(opts: {
  userId?: string
  action: string
  entity: string
  entityId?: string
  before?: unknown
  after?: unknown
  ip?: string
}) {
  try {
    const client = await ensureDbReady()
    await client.auditLog.create({
      data: {
        userId: opts.userId,
        action: opts.action,
        entity: opts.entity,
        entityId: opts.entityId,
        before: opts.before ? JSON.stringify(opts.before) : null,
        after: opts.after ? JSON.stringify(opts.after) : null,
        ip: opts.ip,
      },
    })
  } catch {
    // swallow — audit failures must never break the main flow
  }
}
