import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'
import { fireWebhooks } from '@/lib/events'

export const dynamic = 'force-dynamic'

// POST /api/payments/checkout { leadId, amount, currency, description }
// Creates a Payment intent in our DB. If Stripe is configured, returns a real checkout URL.
// Otherwise returns a simulated checkout URL.
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const leadId = body.leadId ? String(body.leadId) : null
  const amount = typeof body.amount === 'number' ? body.amount : 0
  const currency = typeof body.currency === 'string' ? body.currency.toLowerCase() : 'usd'
  const description = typeof body.description === 'string' ? body.description : 'Creed CRM invoice'
  if (amount <= 0) return err('amount must be > 0', 422)

  let providerPaymentId: string | null = null
  let invoiceUrl: string | null = null

  if (process.env.STRIPE_SECRET_KEY) {
    try {
      const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          'mode': 'payment',
          'payment_method_types[0]': 'card',
          'line_items[0][quantity]': '1',
          'line_items[0][price_data][currency]': currency,
          'line_items[0][price_data][unit_amount]': String(Math.round(amount * 100)),
          'line_items[0][price_data][product_data][name]': description,
          'success_url': `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://creed-bixx.vercel.app'}/?payment=success`,
          'cancel_url': `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://creed-bixx.vercel.app'}/?payment=cancelled`,
        }).toString(),
      })
      const data = await res.json() as { id?: string; url?: string }
      providerPaymentId = data.id ?? null
      invoiceUrl = data.url ?? null
    } catch (e) {
      console.warn('[payments/checkout] Stripe call failed', e)
    }
  }

  if (!invoiceUrl) {
    // Simulated
    providerPaymentId = `sim_${Date.now().toString(36)}`
    invoiceUrl = `https://checkout.example.com/sim/${providerPaymentId}`
  }

  const payment = await db.payment.create({
    data: { leadId, userId, amount, currency: currency.toUpperCase(), status: 'pending', provider: 'stripe', providerPaymentId, invoiceUrl, description },
  })

  await audit({ userId, action: 'create', entity: 'payment', entityId: payment.id, after: payment })
  await fireWebhooks('payment.created', payment)

  return ok(payment)
})
