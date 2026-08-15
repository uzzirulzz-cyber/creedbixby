// VectorEngine AI client — OpenAI-compatible API gateway
// Supports 566+ models: GPT-4o, Claude, GLM, DeepSeek, Llama, Gemini, etc.
// Docs: https://api.vectorengine.ai (OpenAI-compatible /v1/chat/completions)
//
// On Vercel, this replaces the bundled z-ai-web-dev-sdk (which only works in dev
// because the sandbox token isn't reachable from Vercel's servers).
//
// Configuration:
//   - Reads apiKey + model from the Integration table (provider='openai')
//   - Falls back to ZAI.create() if no VectorEngine key is configured
//   - Falls back to heuristic responses if neither is available

import { db } from '@/lib/db'
import { ensureDbReady } from '@/lib/db'

const VECTORENGINE_BASE_URL = 'https://api.vectorengine.ai/v1'
const DEFAULT_MODEL = 'glm-4.5-flash' // fast + cheap, great for chat
const REASONING_MODEL = 'glm-4.5' // more capable for scoring/summarize

interface VectorEngineConfig {
  apiKey: string
  model: string
  baseUrl: string
}

let cachedConfig: VectorEngineConfig | null | undefined = undefined

async function getVectorEngineConfig(): Promise<VectorEngineConfig | null> {
  if (cachedConfig !== undefined) return cachedConfig
  // 1. Prefer env var (shared across all serverless instances — recommended for Vercel)
  if (process.env.VECTORENGINE_API_KEY) {
    cachedConfig = {
      apiKey: process.env.VECTORENGINE_API_KEY,
      model: process.env.VECTORENGINE_MODEL || DEFAULT_MODEL,
      baseUrl: VECTORENGINE_BASE_URL,
    }
    return cachedConfig
  }
  // 2. Fall back to DB-stored config (per-instance on Vercel serverless)
  try {
    const client = await ensureDbReady()
    const integration = await client.integration.findUnique({ where: { provider: 'openai' } })
    if (!integration || integration.status !== 'connected') {
      cachedConfig = null
      return null
    }
    const config = JSON.parse(integration.config || '{}') as { apiKey?: string; model?: string; baseUrl?: string }
    if (!config.apiKey) {
      cachedConfig = null
      return null
    }
    cachedConfig = {
      apiKey: config.apiKey,
      model: config.model || DEFAULT_MODEL,
      baseUrl: config.baseUrl || VECTORENGINE_BASE_URL,
    }
    return cachedConfig
  } catch (e) {
    console.warn('[vectorengine] config load failed', e)
    return null
  }
}

// Invalidate cache when config is updated
export function invalidateVectorEngineConfig() {
  cachedConfig = undefined
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface ChatCompletionOptions {
  messages: ChatMessage[]
  temperature?: number
  maxTokens?: number
  model?: string
  responseFormat?: 'text' | 'json_object'
}

export interface ChatCompletionResult {
  content: string
  model: string
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number }
}

// Check if VectorEngine is configured
export async function isVectorEngineConfigured(): Promise<boolean> {
  const cfg = await getVectorEngineConfig()
  return !!cfg
}

// Call VectorEngine chat completions (OpenAI-compatible)
export async function createChatCompletion(opts: ChatCompletionOptions): Promise<ChatCompletionResult> {
  const cfg = await getVectorEngineConfig()
  if (!cfg) {
    throw new Error('VectorEngine not configured. Set API key in Integrations → OpenAI / Z.AI.')
  }

  const model = opts.model || cfg.model
  const body: Record<string, unknown> = {
    model,
    messages: opts.messages,
    temperature: opts.temperature ?? 0.6,
    max_tokens: opts.maxTokens ?? 800,
  }
  if (opts.responseFormat === 'json_object') {
    body.response_format = { type: 'json_object' }
  }

  const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${cfg.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    let errObj: Record<string, unknown> | null = null
    try { errObj = JSON.parse(errText) } catch {}
    const msg = (errObj?.error as { message?: string })?.message ?? errText ?? res.statusText
    throw new Error(`VectorEngine API error (${res.status}): ${msg}`)
  }

  const data = await res.json() as {
    choices: Array<{ message: { content: string } }>
    model: string
    usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number }
  }

  return {
    content: data.choices[0]?.message?.content ?? '',
    model: data.model,
    usage: data.usage ? {
      promptTokens: data.usage.prompt_tokens,
      completionTokens: data.usage.completion_tokens,
      totalTokens: data.usage.total_tokens,
    } : undefined,
  }
}

// Test the API key by listing models (returns first model name on success)
export async function testVectorEngineKey(apiKey: string): Promise<{ ok: boolean; modelCount: number; sampleModel: string; error?: string }> {
  try {
    const res = await fetch(`${VECTORENGINE_BASE_URL}/models`, {
      headers: { 'Authorization': `Bearer ${apiKey}` },
    })
    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      return { ok: false, modelCount: 0, sampleModel: '', error: `HTTP ${res.status}: ${errText.slice(0, 200)}` }
    }
    const data = await res.json() as { data: Array<{ id: string }> }
    return {
      ok: true,
      modelCount: data.data?.length ?? 0,
      sampleModel: data.data?.[0]?.id ?? '',
    }
  } catch (e) {
    return { ok: false, modelCount: 0, sampleModel: '', error: e instanceof Error ? e.message : 'unknown' }
  }
}

// Get the list of recommended models for the dropdown
export const RECOMMENDED_MODELS = [
  { id: 'glm-4.5-flash', label: 'GLM-4.5 Flash (fast, cheap, recommended)', category: 'fast' },
  { id: 'glm-4.5', label: 'GLM-4.5 (balanced)', category: 'balanced' },
  { id: 'glm-5-turbo', label: 'GLM-5 Turbo (most capable GLM)', category: 'capable' },
  { id: 'gpt-4o-mini-2024-07-18', label: 'GPT-4o Mini (fast, cheap)', category: 'fast' },
  { id: 'gpt-4o', label: 'GPT-4o (capable)', category: 'capable' },
  { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4 (Anthropic)', category: 'capable' },
  { id: 'claude-opus-5', label: 'Claude Opus 5 (most capable)', category: 'capable' },
  { id: 'deepseek-v3-0324', label: 'DeepSeek V3', category: 'balanced' },
  { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner (chain-of-thought)', category: 'reasoning' },
  { id: 'llama-3-70b', label: 'Llama 3 70B (open source)', category: 'balanced' },
] as const
