import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'
import { fireWebhooks } from '@/lib/events'

export const dynamic = 'force-dynamic'

// POST /api/emails/send { to, subject, body, contactId?, provider? }
// In production this would call Resend/SES. Here we simulate delivery.
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const to = String(body.to ?? '').trim()
  const subject = String(body.subject ?? '').trim()
  const bodyText = String(body.body ?? '').trim()
  if (!to || !subject || !bodyText) return err('to, subject and body are required', 422)

  // Try Resend if a key is configured, otherwise simulate
  let status: 'sent' | 'queued' | 'failed' = 'queued'
  let messageId: string | null = null
  let error: string | null = null

  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.RESEND_FROM ?? 'Creed CRM <team@creed-bixx.vercel.app>',
          to, subject, text: bodyText,
        }),
      })
      const data = await res.json() as { id?: string; message?: string }
      if (res.ok) { status = 'sent'; messageId = data.id ?? null }
      else { status = 'failed'; error = data.message ?? 'Resend error' }
    } catch (e) {
      status = 'failed'; error = e instanceof Error ? e.message : 'network error'
    }
  } else {
    // Simulate delivery
    status = 'sent'
    messageId = `sim_${Date.now().toString(36)}`
  }

  const log = await db.emailLog.create({
    data: {
      to, from: 'team@creed-bixx.vercel.app', subject, body: bodyText,
      status, provider: 'resend', contactId: body.contactId ? String(body.contactId) : null,
      userId, messageId, error, sentAt: status === 'sent' ? new Date() : null,
    },
  })

  await audit({ userId, action: 'create', entity: 'email', entityId: log.id, after: log })
  await fireWebhooks('email.sent', log)

  return ok(log)
})
