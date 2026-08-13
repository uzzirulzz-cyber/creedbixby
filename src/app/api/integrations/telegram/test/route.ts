import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

// POST /api/integrations/telegram/test  { botToken?, chatId? }
// Tests the Telegram bot by sending a test message.
// If botToken + chatId are provided in body, uses those (for pre-save testing).
// Otherwise reads from saved integration config.
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<{ botToken?: string; chatId?: string }>(req)
  const userId = await getCurrentUserId()

  let botToken = body.botToken
  let chatId = body.chatId

  // Fall back to saved config
  if (!botToken || !chatId) {
    const integration = await db.integration.findUnique({ where: { provider: 'telegram' } })
    if (integration) {
      const cfg = JSON.parse(integration.config || '{}') as { botToken?: string; chatId?: string }
      botToken = botToken ?? cfg.botToken
      chatId = chatId ?? cfg.chatId
    }
  }

  if (!botToken || !chatId) {
    return err('Bot token and chat ID are required. Get them from @BotFather and @userinfobot on Telegram.', 422)
  }

  // 1. Validate the bot token by calling getMe
  try {
    const meRes = await fetch(`https://api.telegram.org/bot${botToken}/getMe`)
    const me = await meRes.json() as { ok: boolean; result?: { username: string; first_name: string; id: number }; description?: string }
    if (!me.ok) {
      return err(`Invalid bot token: ${me.description ?? 'unknown error'}`, 400)
    }

    // 2. Send a test message
    const testMsg = [
      '🤖 <b>Creed CRM Telegram Integration</b>',
      '',
      '✅ Your bot is connected successfully!',
      '',
      `Bot: <b>@${me.result!.username}</b> (${me.result!.first_name})`,
      `Chat ID: <code>${chatId}</code>`,
      '',
      'You will now receive notifications for:',
      '• 🎯 New leads created',
      '• 🏆 Deals won',
      '• 💳 Payments received',
      '• ⏰ Daily summaries',
      '',
      `🕐 ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' })}`,
    ].join('\n')

    const sendRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: testMsg,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    })
    const send = await sendRes.json() as { ok: boolean; description?: string }

    if (!send.ok) {
      return err(`Bot valid but couldn't send to chat ${chatId}: ${send.description ?? 'unknown'}. Make sure you've sent /start to the bot first.`, 400)
    }

    // 3. Save the config + mark as connected
    const existing = await db.integration.findUnique({ where: { provider: 'telegram' } })
    if (existing) {
      await db.integration.update({
        where: { provider: 'telegram' },
        data: { status: 'connected', config: JSON.stringify({ botToken, chatId, botUsername: me.result!.username }), lastSyncAt: new Date() },
      })
    } else {
      await db.integration.create({
        data: {
          provider: 'telegram',
          status: 'connected',
          config: JSON.stringify({ botToken, chatId, botUsername: me.result!.username }),
          lastSyncAt: new Date(),
        },
      })
    }

    await audit({ userId, action: 'update', entity: 'integration', entityId: 'telegram', after: { status: 'connected', botUsername: me.result!.username } })

    return ok({
      connected: true,
      botUsername: me.result!.username,
      botName: me.result!.first_name,
      chatId,
      message: 'Test message sent successfully. Check your Telegram!',
    })
  } catch (e) {
    return err(`Connection failed: ${e instanceof Error ? e.message : 'unknown error'}`, 500)
  }
})
