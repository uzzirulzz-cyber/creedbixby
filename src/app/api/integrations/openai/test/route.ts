import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'
import { testVectorEngineKey, invalidateVectorEngineConfig, RECOMMENDED_MODELS } from '@/lib/vectorengine'

export const dynamic = 'force-dynamic'

// POST /api/integrations/openai/test  { apiKey?, model? }
// Tests the VectorEngine API key by listing models.
// If apiKey is in body, uses that (for pre-save testing).
// Otherwise reads from saved integration config.
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<{ apiKey?: string; model?: string }>(req)
  const userId = await getCurrentUserId()

  let apiKey = body.apiKey

  // Fall back to saved config
  if (!apiKey) {
    const integration = await db.integration.findUnique({ where: { provider: 'openai' } })
    if (integration) {
      const cfg = JSON.parse(integration.config || '{}') as { apiKey?: string }
      apiKey = cfg.apiKey
    }
  }

  if (!apiKey) {
    return err('API key is required. Get one at https://api.vectorengine.ai/console/personal', 422)
  }

  const result = await testVectorEngineKey(apiKey)
  if (!result.ok) {
    return err(`API key validation failed: ${result.error ?? 'unknown'}`, 400)
  }

  // Save the config + mark as connected
  const model = body.model || RECOMMENDED_MODELS[0].id
  const existing = await db.integration.findUnique({ where: { provider: 'openai' } })
  const config = { apiKey, model, baseUrl: 'https://api.vectorengine.ai/v1' }
  if (existing) {
    await db.integration.update({
      where: { provider: 'openai' },
      data: { status: 'connected', config: JSON.stringify(config), lastSyncAt: new Date() },
    })
  } else {
    await db.integration.create({
      data: {
        provider: 'openai',
        status: 'connected',
        config: JSON.stringify(config),
        lastSyncAt: new Date(),
      },
    })
  }
  invalidateVectorEngineConfig()

  await audit({ userId, action: 'update', entity: 'integration', entityId: 'openai', after: { status: 'connected', model, modelCount: result.modelCount } })

  // Send a test chat message to verify end-to-end
  let testResponse = ''
  try {
    const res = await fetch('https://api.vectorengine.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: 'You are Creed AI. Respond with a single short sentence confirming you are connected.' },
          { role: 'user', content: 'Confirm connection.' },
        ],
        max_tokens: 40,
        temperature: 0.5,
      }),
    })
    const data = await res.json() as { choices: Array<{ message: { content: string } }> }
    testResponse = data.choices[0]?.message?.content ?? ''
  } catch (e) {
    testResponse = `(models list verified, chat test skipped: ${e instanceof Error ? e.message : ''})`
  }

  return ok({
    connected: true,
    modelCount: result.modelCount,
    sampleModel: result.sampleModel,
    selectedModel: model,
    testResponse,
    message: `✓ VectorEngine API key valid — ${result.modelCount} models available. Test chat: "${testResponse.slice(0, 100)}"`,
  })
})
