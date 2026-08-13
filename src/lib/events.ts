// Fire outbound webhooks for any event.
import { db } from '@/lib/db'
import { sendTelegramMessage, formatLeadMessage, formatDealWonMessage, formatPaymentMessage } from '@/lib/telegram'

export async function fireWebhooks(event: string, payload: unknown) {
  const hooks = await db.webhook.findMany({ where: { event, active: true } })
  await Promise.all(
    hooks.map(async (h) => {
      try {
        const res = await fetch(h.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Creed-Event': event, 'X-Creed-Secret': h.secret ?? '' },
          body: JSON.stringify({ event, payload, ts: Date.now() }),
        })
        await db.webhook.update({ where: { id: h.id }, data: { lastFiredAt: new Date(), lastStatus: res.status } })
      } catch (e) {
        console.warn('[webhook] fire failed', h.url, e)
      }
    })
  )

  // Also fire Telegram notification if configured
  try {
    if (event === 'lead.created' && payload && typeof payload === 'object' && 'name' in payload) {
      await sendTelegramMessage(formatLeadMessage(payload as Parameters<typeof formatLeadMessage>[0]))
    } else if (event === 'deal.won' && payload && typeof payload === 'object' && 'name' in payload) {
      await sendTelegramMessage(formatDealWonMessage(payload as { name: string; value: number; currency: string }))
    } else if (event === 'payment.created' && payload && typeof payload === 'object') {
      const p = payload as { amount: number; currency: string; description: string | null; lead?: { name: string } | null }
      await sendTelegramMessage(formatPaymentMessage(p))
    } else if (event === 'payment.succeeded' && payload && typeof payload === 'object') {
      const p = payload as { amount: number; currency: string; description: string | null; lead?: { name: string } | null }
      await sendTelegramMessage(formatPaymentMessage(p))
    }
  } catch (e) {
    console.warn('[telegram] notification failed', e)
  }
}

export async function recordEvent(opts: { userId?: string; type: string; entity?: string; entityId?: string; value?: number; meta?: Record<string, unknown> }) {
  await db.analyticsEvent.create({
    data: {
      type: opts.type,
      entity: opts.entity,
      entityId: opts.entityId,
      userId: opts.userId,
      value: opts.value,
      meta: JSON.stringify(opts.meta ?? {}),
    },
  })
}
