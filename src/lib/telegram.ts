// Telegram Bot API helper — sends messages via Telegram Bot API (100% free, no API key cost)
// Get a bot token from @BotFather on Telegram, then chat ID from @userinfobot
import { db } from '@/lib/db'
import { ensureDbReady } from '@/lib/db'

let cachedConfig: { botToken: string; chatId: string } | null | undefined = undefined

async function getTelegramConfig(): Promise<{ botToken: string; chatId: string } | null> {
  if (cachedConfig !== undefined) return cachedConfig
  try {
    const client = await ensureDbReady()
    const integration = await client.integration.findUnique({ where: { provider: 'telegram' } })
    if (!integration || integration.status !== 'connected') {
      cachedConfig = null
      return null
    }
    const config = JSON.parse(integration.config || '{}') as { botToken?: string; chatId?: string }
    if (!config.botToken || !config.chatId) {
      cachedConfig = null
      return null
    }
    cachedConfig = { botToken: config.botToken, chatId: config.chatId }
    return cachedConfig
  } catch (e) {
    console.warn('[telegram] config load failed', e)
    return null
  }
}

export async function sendTelegramMessage(text: string, opts?: { parseMode?: 'HTML' | 'Markdown' }): Promise<boolean> {
  const cfg = await getTelegramConfig()
  if (!cfg) return false
  try {
    const res = await fetch(`https://api.telegram.org/bot${cfg.botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: cfg.chatId,
        text,
        parse_mode: opts?.parseMode ?? 'HTML',
        disable_web_page_preview: true,
      }),
    })
    const data = await res.json() as { ok: boolean; description?: string }
    if (!data.ok) {
      console.warn('[telegram] sendMessage failed:', data.description)
      return false
    }
    // Update lastSyncAt
    const client = await ensureDbReady()
    await client.integration.update({ where: { provider: 'telegram' }, data: { lastSyncAt: new Date() } }).catch(() => {})
    return true
  } catch (e) {
    console.warn('[telegram] sendMessage error', e)
    return false
  }
}

// Format helpers for common CRM events
export function formatLeadMessage(lead: { name: string; email: string | null; value: number; currency: string; stage: string; source: string | null; company: string | null; aiScore: number | null }): string {
  return [
    '🎯 <b>New Lead Created</b>',
    '',
    `<b>${escapeHtml(lead.name)}</b>`,
    lead.company ? `🏢 ${escapeHtml(lead.company)}` : '',
    lead.email ? `✉️ ${escapeHtml(lead.email)}` : '',
    `💰 ${lead.value.toLocaleString()} ${lead.currency}`,
    `📊 Stage: <b>${escapeHtml(lead.stage)}</b>`,
    lead.source ? `🔗 Source: ${escapeHtml(lead.source)}` : '',
    lead.aiScore !== null ? `🤖 AI Score: <b>${lead.aiScore}/100</b>` : '',
    '',
    `🕐 ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' })} (PKT)`,
  ].filter(Boolean).join('\n')
}

export function formatDealWonMessage(lead: { name: string; value: number; currency: string }): string {
  return [
    '🏆 <b>Deal Won!</b>',
    '',
    `<b>${escapeHtml(lead.name)}</b>`,
    `💰 Revenue: <b>${lead.value.toLocaleString()} ${lead.currency}</b>`,
    '',
    '🎉 Great job team!',
  ].join('\n')
}

export function formatPaymentMessage(payment: { amount: number; currency: string; description: string | null; lead?: { name: string } | null }): string {
  return [
    '💳 <b>Payment Received</b>',
    '',
    `💰 Amount: <b>${payment.amount.toLocaleString()} ${payment.currency}</b>`,
    payment.lead?.name ? `🎯 Lead: ${escapeHtml(payment.lead.name)}` : '',
    payment.description ? `📝 ${escapeHtml(payment.description)}` : '',
    '',
    `🕐 ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' })}`,
  ].filter(Boolean).join('\n')
}

export function formatDailySummary(stats: {
  totalLeads: number
  newLeadsWeek: number
  openPipelineValue: number
  wonDealsValue: number
  pendingFollowUps: number
  overdueFollowUps: number
}): string {
  return [
    '📊 <b>Daily CRM Summary</b>',
    '',
    `🎯 Total leads: <b>${stats.totalLeads}</b> (+${stats.newLeadsWeek} this week)`,
    `💼 Open pipeline: <b>${stats.openPipelineValue.toLocaleString()} USD</b>`,
    `🏆 Won revenue: <b>${stats.wonDealsValue.toLocaleString()} USD</b>`,
    `⏰ Pending follow-ups: <b>${stats.pendingFollowUps}</b>${stats.overdueFollowUps > 0 ? ` (${stats.overdueFollowUps} overdue!)` : ''}`,
    '',
    `🕐 ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' })}`,
  ].join('\n')
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c))
}
