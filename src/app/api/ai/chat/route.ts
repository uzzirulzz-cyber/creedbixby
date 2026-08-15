import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'
import { ensureZaiConfig } from '@/lib/zai-config'
import { createChatCompletion, isVectorEngineConfigured } from '@/lib/vectorengine'
import ZAI from 'z-ai-web-dev-sdk'

export const dynamic = 'force-dynamic'

const SYSTEM_PROMPT = `You are Creed AI — the built-in sales assistant inside the Creed CRM.
You help the user with:
- Drafting outreach emails, follow-ups, call scripts
- Summarizing lead / deal context
- Suggesting next-best-actions for stalled deals
- Scoring leads based on firmographic + behavioral signals
- Answering CRM-productivity questions

Tone: concise, professional, slightly punchy. Always prefer specific recommendations over generic platitudes. When you suggest content with placeholders, use {{variable}} syntax. Keep responses under 250 words unless asked for more.`

interface ChatMessage { role: 'system' | 'user' | 'assistant'; content: string }

async function callAI(opts: { messages: ChatMessage[]; temperature?: number; maxTokens?: number; responseFormat?: 'text' | 'json_object' }): Promise<{ content: string; source: string }> {
  // 1. Try VectorEngine first (works on Vercel production)
  if (await isVectorEngineConfigured()) {
    try {
      const res = await createChatCompletion({
        messages: opts.messages,
        temperature: opts.temperature,
        maxTokens: opts.maxTokens,
        responseFormat: opts.responseFormat,
      })
      return { content: res.content, source: 'vectorengine' }
    } catch (e) {
      console.warn('[ai/chat] VectorEngine failed, falling back to ZAI:', e instanceof Error ? e.message : '')
    }
  }

  // 2. Fall back to Z.AI SDK (works in dev with bundled sandbox token)
  try {
    ensureZaiConfig()
    const zai = await ZAI.create()
    const completion = await zai.chat.completions.create({
      messages: opts.messages,
      temperature: opts.temperature ?? 0.6,
      max_tokens: opts.maxTokens ?? 600,
    } as Parameters<typeof zai.chat.completions.create>[0])
    return { content: completion.choices[0]?.message?.content ?? '', source: 'zai' }
  } catch (e) {
    throw new Error(`AI backend unavailable: ${e instanceof Error ? e.message : 'unknown'}`)
  }
}

export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<{ message?: string; threadId?: string; context?: string }>(req)
  const message = String(body.message ?? '').trim()
  if (!message) return err('message is required', 422)

  const userId = await getCurrentUserId()

  // Get or create thread
  let thread = body.threadId ? await db.aiThread.findUnique({ where: { id: body.threadId }, include: { messages: { orderBy: { createdAt: 'asc' }, take: 12 } } }) : null
  if (!thread) {
    thread = await db.aiThread.create({
      data: { userId, title: message.slice(0, 60), context: body.context ?? null },
      include: { messages: true },
    })
  }

  // Save user message
  await db.aiMessage.create({ data: { threadId: thread.id, role: 'user', content: message, meta: '{}' } })

  // Build history for the LLM
  const history = (thread.messages ?? []).map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }))
  history.push({ role: 'user', content: message })

  // Pull CRM context if asked about a lead/contact
  let crmContext = ''
  if (body.context?.startsWith('lead:')) {
    const leadId = body.context.slice(5)
    const lead = await db.lead.findUnique({ where: { id: leadId }, include: { companyRel: true, contact: true, followUps: { take: 5, orderBy: { dueAt: 'desc' } } } })
    if (lead) {
      crmContext = `\n\n[CRM CONTEXT]\nLead: ${lead.name}\nStage: ${lead.stage}\nValue: ${lead.value} ${lead.currency}\nCompany: ${lead.companyRel?.name ?? lead.company}\nContact: ${lead.contact?.firstName ?? ''} ${lead.contact?.lastName ?? ''}\nNotes: ${lead.notes ?? 'n/a'}\nTags: ${lead.tags}\nLast follow-ups: ${lead.followUps.map((f) => f.title).join(' | ') || 'none'}`
    }
  }

  let assistantContent: string
  try {
    const messages: ChatMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history,
      ...(crmContext ? [{ role: 'system' as const, content: crmContext }] : []),
    ]
    const res = await callAI({ messages, temperature: 0.6, maxTokens: 600 })
    assistantContent = res.content || 'I could not generate a response. Please try again.'
  } catch (e) {
    console.error('[ai/chat] all AI backends failed', e)
    const errMsg = e instanceof Error ? e.message : 'unknown'
    if (errMsg.includes('not configured') || errMsg.includes('unavailable')) {
      assistantContent = `👋 I'm Creed AI. To enable AI chat, configure the **OpenAI / Z.AI** integration in Settings → Integrations with a VectorEngine API key.

**What works without a key:**
- ✅ AI lead scoring (heuristic)
- ✅ AI lead summaries (template)
- ✅ All CRM features

**To enable full AI chat:**
1. Get a VectorEngine API key (supports GPT-4o, Claude, GLM, DeepSeek — 566+ models)
2. Go to Integrations → OpenAI / Z.AI → Configure → paste the key → Test connection

Your message was: "${message.slice(0, 200)}"`
    } else {
      assistantContent = `I'm here to help, but the AI backend returned an error: ${errMsg}. Please retry in a moment.`
    }
  }

  const aiMsg = await db.aiMessage.create({ data: { threadId: thread.id, role: 'assistant', content: assistantContent, meta: '{}' } })

  return ok({ threadId: thread.id, messageId: aiMsg.id, content: assistantContent })
})
