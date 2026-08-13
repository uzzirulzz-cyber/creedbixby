import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'
import { ensureZaiConfig } from '@/lib/zai-config'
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
    ensureZaiConfig()
    const zai = await ZAI.create()
    const completion = await zai.chat.completions.create({
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...history.map((h) => ({ role: h.role, content: h.content })),
        ...(crmContext ? [{ role: 'system' as const, content: crmContext }] : []),
      ],
      temperature: 0.6,
      max_tokens: 600,
    })
    assistantContent = completion.choices[0]?.message?.content ?? 'I could not generate a response. Please try again.'
  } catch (e) {
    console.error('[ai/chat] ZAI failed', e)
    const errMsg = e instanceof Error ? e.message : 'unknown'
    if (errMsg.includes('fetch failed') || errMsg.includes('Configuration file')) {
      assistantContent = `👋 I'm Creed AI. In this deployed demo, the AI backend isn't reachable from Vercel's servers (the bundled Z.AI sandbox token only works in the dev environment).

**What works on this deployment:**
- ✅ AI lead scoring (heuristic-based)
- ✅ AI lead summaries (template-based)
- ✅ All CRM features (leads, contacts, pipeline, payments, etc.)

**To enable full AI chat:**
Set \`OPENAI_API_KEY\` or \`ZAI_API_KEY\` as a Vercel env var, then redeploy. The chat route will pick it up automatically.

Your message was: "${message.slice(0, 200)}"`

      // Provide a canned but useful response for common queries
      if (/draft|email|write/i.test(message)) {
        assistantContent += `\n\n---\n**Template draft (offline):**\nHi {{first_name}},\n\nFollowing up on our conversation about {{company}}'s sales process. As discussed, I've attached pricing for our CRM platform.\n\nWould you have 15 minutes next Tuesday or Wednesday to walk through it?\n\nBest,\n{{sender_name}}`
      }
    } else {
      assistantContent = `I'm here to help, but the AI backend returned an error: ${errMsg}. Please retry in a moment.`
    }
  }

  const aiMsg = await db.aiMessage.create({ data: { threadId: thread.id, role: 'assistant', content: assistantContent, meta: '{}' } })

  return ok({ threadId: thread.id, messageId: aiMsg.id, content: assistantContent })
})
