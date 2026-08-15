import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, notFound, err, withErrorHandler, parseBody } from '@/lib/api'
import { ensureZaiConfig } from '@/lib/zai-config'
import { createChatCompletion, isVectorEngineConfigured } from '@/lib/vectorengine'
import ZAI from 'z-ai-web-dev-sdk'

export const dynamic = 'force-dynamic'

async function callAI(messages: Array<{ role: 'system' | 'user'; content: string }>, temperature = 0.4, maxTokens = 280): Promise<string> {
  if (await isVectorEngineConfigured()) {
    try {
      const res = await createChatCompletion({ messages, temperature, maxTokens })
      return res.content
    } catch (e) {
      console.warn('[ai/summarize] VectorEngine failed, falling back:', e instanceof Error ? e.message : '')
    }
  }
  ensureZaiConfig()
  const zai = await ZAI.create()
  const completion = await zai.chat.completions.create({
    messages,
    temperature,
    max_tokens: maxTokens,
  } as Parameters<typeof zai.chat.completions.create>[0])
  return completion.choices[0]?.message?.content ?? ''
}

// POST /api/ai/summarize { leadId }
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<{ leadId?: string }>(req)
  if (!body.leadId) return err('leadId is required', 422)
  const userId = await getCurrentUserId()

  const lead = await db.lead.findUnique({
    where: { id: body.leadId },
    include: { companyRel: true, contact: true, followUps: { take: 8, orderBy: { dueAt: 'desc' } }, payments: { take: 5 }, tasks: { take: 5 } },
  })
  if (!lead) return notFound('Lead not found')

  const context = {
    lead: { name: lead.name, email: lead.email, stage: lead.stage, value: lead.value, currency: lead.currency, source: lead.source, tags: lead.tags, notes: lead.notes, createdAt: lead.createdAt },
    company: lead.companyRel ? { name: lead.companyRel.name, industry: lead.companyRel.industry, size: lead.companyRel.size, revenue: lead.companyRel.revenue } : null,
    contact: lead.contact ? { name: `${lead.contact.firstName} ${lead.contact.lastName}`, title: lead.contact.title, email: lead.contact.email } : null,
    followUps: lead.followUps.map((f) => ({ type: f.type, title: f.title, status: f.status, dueAt: f.dueAt })),
    payments: lead.payments.map((p) => ({ amount: p.amount, status: p.status })),
    tasks: lead.tasks.map((t) => ({ title: t.title, status: t.status, priority: t.priority })),
  }

  let summary = ''
  try {
    summary = await callAI([
      { role: 'system', content: 'You summarize CRM lead records for sales reps. Produce a crisp 4-bullet summary: (1) who they are, (2) where they are in the funnel, (3) what\'s been done, (4) recommended next step. Plain text, no markdown headings.' },
      { role: 'user', content: JSON.stringify(context) },
    ], 0.4, 280)
  } catch (e) {
    console.error('[ai/summarize] AI failed', e)
    summary = `Summary unavailable (AI backend error). Stage: ${lead.stage}, value ${lead.value} ${lead.currency}, ${lead.followUps.length} follow-ups, ${lead.tasks.length} tasks.`
  }

  await db.lead.update({ where: { id: lead.id }, data: { aiSummary: summary } })
  await audit({ userId, action: 'update', entity: 'lead', entityId: lead.id, after: { aiSummary: summary } })

  return ok({ leadId: lead.id, summary })
})
