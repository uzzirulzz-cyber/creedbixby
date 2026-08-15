import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, notFound, err, withErrorHandler, parseBody } from '@/lib/api'
import { ensureZaiConfig } from '@/lib/zai-config'
import { createChatCompletion, isVectorEngineConfigured } from '@/lib/vectorengine'
import ZAI from 'z-ai-web-dev-sdk'

export const dynamic = 'force-dynamic'

async function callAIJSON(messages: Array<{ role: 'system' | 'user'; content: string }>, temperature = 0.3, maxTokens = 280): Promise<string> {
  // 1. Try VectorEngine with JSON response format
  if (await isVectorEngineConfigured()) {
    try {
      const res = await createChatCompletion({ messages, temperature, maxTokens, responseFormat: 'json_object' })
      return res.content
    } catch (e) {
      console.warn('[ai/lead-score] VectorEngine failed, falling back:', e instanceof Error ? e.message : '')
    }
  }
  // 2. Fall back to Z.AI
  ensureZaiConfig()
  const zai = await ZAI.create()
  const completion = await zai.chat.completions.create({
    messages,
    temperature,
    max_tokens: maxTokens,
    response_format: { type: 'json_object' },
  } as Parameters<typeof zai.chat.completions.create>[0])
  return completion.choices[0]?.message?.content ?? '{}'
}

// POST /api/ai/lead-score  { leadId } | { lead: {...} }
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()

  let lead = null as Awaited<ReturnType<typeof db.lead.findUnique>>
  if (typeof body.leadId === 'string') {
    lead = await db.lead.findUnique({ where: { id: body.leadId }, include: { companyRel: true, contact: true, followUps: { take: 5, orderBy: { dueAt: 'desc' } } } })
    if (!lead) return notFound('Lead not found')
  }

  const payload = lead
    ? {
        name: lead.name, email: lead.email, company: lead.companyRel?.name ?? lead.company, stage: lead.stage,
        value: lead.value, currency: lead.currency, source: lead.source, tags: lead.tags,
        notes: lead.notes, followUpCount: lead.followUps.length, hasContact: !!lead.contact,
        daysSinceCreated: Math.floor((Date.now() - lead.createdAt.getTime()) / 86400000),
      }
    : body.lead

  let score = 50
  let reasoning = ''
  try {
    const raw = await callAIJSON([
      { role: 'system', content: 'You are a lead-scoring engine. Given lead context, return JSON: {"score": 0-100, "reasoning": "short explanation"}. Score on intent (source, behavior), fit (company size/industry), engagement (follow-ups), and recency. Be conservative — only score above 80 for clearly qualified, ready-to-buy leads.' },
      { role: 'user', content: JSON.stringify(payload) },
    ], 0.3, 200)
    // Strip markdown code fences if present (GLM models wrap JSON in ```json ... ```)
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim()
    const parsed = JSON.parse(cleaned) as { score?: number; reasoning?: string }
    if (typeof parsed.score === 'number') score = Math.max(0, Math.min(100, Math.round(parsed.score)))
    if (typeof parsed.reasoning === 'string') reasoning = parsed.reasoning
  } catch (e) {
    console.error('[ai/lead-score] AI failed', e)
    // Fallback heuristic
    const baseStage: Record<string, number> = { new: 20, contacted: 35, qualified: 55, proposal: 75, negotiation: 85, won: 100, lost: 0 }
    score = baseStage[lead?.stage ?? 'new'] ?? 50
    if (lead && lead.value > 50000) score += 5
    reasoning = `Heuristic score (AI backend unavailable). Base stage ${lead?.stage}: ${score}.`
  }

  // Persist
  if (lead) {
    await db.lead.update({ where: { id: lead.id }, data: { aiScore: score, aiSummary: reasoning } })
    await audit({ userId, action: 'update', entity: 'lead', entityId: lead.id, after: { aiScore: score, aiSummary: reasoning } })
  }

  return ok({ leadId: lead?.id ?? null, score, reasoning })
})
