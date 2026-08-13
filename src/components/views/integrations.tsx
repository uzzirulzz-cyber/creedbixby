'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Sparkles, Mail, CreditCard, Calendar, MessageSquare, Hash, Users, Plug,
  CheckCircle2, RefreshCw, Send, Globe, Cloud, ExternalLink, Loader2
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { formatRelative, INTEGRATION_PROVIDERS } from '@/lib/crm'

interface IntegrationRow {
  id: string; provider: string; status: string;
  config: Record<string, unknown>; lastSyncAt: string | null;
}

const ICONS: Record<string, typeof Sparkles> = {
  openai: Sparkles, telegram: Send, resend: Mail, stripe: CreditCard, google: Calendar,
  twilio: MessageSquare, slack: Hash, mastodon: Globe, bluesky: Cloud, hubspot: Users, zapier: Plug,
}

// Providers with custom config UI (not just a single API key)
const CUSTOM_CONFIG: Record<string, { fields: { key: string; label: string; placeholder: string; type?: string; help?: string }[]; testEndpoint?: string; helpLink?: string; helpText?: string }> = {
  telegram: {
    fields: [
      { key: 'botToken', label: 'Bot Token', placeholder: '123456789:ABCdefGhiJklMnoPqrsTuvWxyz', type: 'password', help: 'Get this from @BotFather on Telegram' },
      { key: 'chatId', label: 'Chat ID', placeholder: '-1001234567890 or 123456789', help: 'Get this from @userinfobot (for you) or add bot to channel and visit @username_to_id_bot' },
    ],
    testEndpoint: '/api/integrations/telegram/test',
    helpLink: 'https://t.me/BotFather',
    helpText: 'Free — no API key cost. Talk to @BotFather to create a bot, then send /start to it from your chat.',
  },
  mastodon: {
    fields: [
      { key: 'instance', label: 'Instance URL', placeholder: 'https://mastodon.social', help: 'Your Mastodon server (e.g. https://fosstodon.org)' },
      { key: 'accessToken', label: 'Access Token', placeholder: 'your-app-access-token', type: 'password', help: 'Create an app at {instance}/settings/applications' },
    ],
    helpLink: 'https://docs.joinmastodon.org/api/',
    helpText: 'Free federated social network. Create an app in your Mastodon settings to get an access token.',
  },
  bluesky: {
    fields: [
      { key: 'identifier', label: 'Handle', placeholder: 'your-handle.bsky.social', help: 'Your Bluesky handle' },
      { key: 'password', label: 'App Password', placeholder: 'xxxx-xxxx-xxxx-xxxx', type: 'password', help: 'Create one at bsky.app/settings/app-passwords' },
    ],
    helpLink: 'https://bsky.app/settings/app-passwords',
    helpText: 'Free social network. Create an app password (not your main password) at bsky.app/settings/app-passwords.',
  },
  resend: {
    fields: [{ key: 'apiKey', label: 'API Key', placeholder: 're_xxxxxxxx', type: 'password' }],
    helpLink: 'https://resend.com/api-keys',
    helpText: 'Free tier: 3,000 emails/month. Get an API key at resend.com.',
  },
  stripe: {
    fields: [{ key: 'secretKey', label: 'Secret Key', placeholder: 'sk_live_xxxx or sk_test_xxxx', type: 'password' }],
    helpLink: 'https://dashboard.stripe.com/apikeys',
    helpText: 'Test mode is free. Get your secret key at dashboard.stripe.com/apikeys.',
  },
  openai: {
    fields: [
      { key: 'apiKey', label: 'VectorEngine API Key', placeholder: 'sk-xxxxxxxxxxxxxxxx', type: 'password', help: 'Get your key at https://api.vectorengine.ai/console/personal' },
      { key: 'model', label: 'Model', placeholder: 'glm-4.5-flash', help: 'Choose a model (566+ available)' },
    ],
    testEndpoint: '/api/integrations/openai/test',
    helpLink: 'https://api.vectorengine.ai/console/personal',
    helpText: 'VectorEngine — 566+ AI models (GPT-4o, Claude, GLM, DeepSeek, Llama). Powers AI chat, lead scoring, and summaries.',
  },
  google: {
    fields: [
      { key: 'clientId', label: 'Client ID', placeholder: 'xxxx.apps.googleusercontent.com' },
      { key: 'clientSecret', label: 'Client Secret', placeholder: 'GOCSPX-xxxx', type: 'password' },
    ],
    helpLink: 'https://console.cloud.google.com/apis/credentials',
    helpText: 'Free OAuth. Create credentials in Google Cloud Console.',
  },
  twilio: {
    fields: [
      { key: 'accountSid', label: 'Account SID', placeholder: 'ACxxxx' },
      { key: 'authToken', label: 'Auth Token', placeholder: 'xxxx', type: 'password' },
      { key: 'fromNumber', label: 'From Number', placeholder: '+1234567890' },
    ],
    helpLink: 'https://console.twilio.com',
    helpText: 'Free trial: $15 credit. Get credentials at console.twilio.com.',
  },
  slack: {
    fields: [{ key: 'webhookUrl', label: 'Webhook URL', placeholder: 'https://hooks.slack.com/services/T0/B0/X', type: 'password' }],
    helpLink: 'https://api.slack.com/messaging/webhooks',
    helpText: 'Free incoming webhook. Create one at api.slack.com/messaging/webhooks.',
  },
  hubspot: {
    fields: [{ key: 'apiKey', label: 'API Key / Private App Token', placeholder: 'pat-xxxx', type: 'password' }],
    helpLink: 'https://developers.hubspot.com/',
    helpText: 'Free CRM. Create a private app at developers.hubspot.com.',
  },
  zapier: {
    fields: [{ key: 'webhookUrl', label: 'Zapier Webhook URL', placeholder: 'https://hooks.zapier.com/hooks/catch/123/abc', type: 'password' }],
    helpLink: 'https://zapier.com/apps/webhook',
    helpText: 'Free tier: 100 tasks/month. Create a Zap with a Webhook trigger.',
  },
}

export function IntegrationsView() {
  const [items, setItems] = useState<IntegrationRow[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<string | null>(null)
  const [formValues, setFormValues] = useState<Record<string, string>>({})
  const [testing, setTesting] = useState<string | null>(null)
  const { toast } = useToast()

  const refresh = async () => {
    setLoading(true)
    try { setItems(await api<IntegrationRow[]>('/api/integrations')) }
    catch (e) { toast({ title: 'Failed', description: e.message, variant: 'destructive' }) }
    finally { setLoading(false) }
  }
  useEffect(() => { refresh() }, [])

  const startEdit = (provider: string, currentConfig: Record<string, unknown>) => {
    setEditing(provider)
    const fields = CUSTOM_CONFIG[provider]?.fields ?? [{ key: 'apiKey', label: 'API Key', placeholder: 'sk_...' }]
    const initialValues: Record<string, string> = {}
    for (const f of fields) {
      initialValues[f.key] = (currentConfig[f.key] as string) ?? ''
    }
    setFormValues(initialValues)
  }

  const saveConfig = async (provider: string) => {
    const fields = CUSTOM_CONFIG[provider]?.fields ?? [{ key: 'apiKey', label: 'API Key', placeholder: '' }]
    const config: Record<string, unknown> = {}
    for (const f of fields) {
      config[f.key] = formValues[f.key] || null
    }
    try {
      await api(`/api/integrations/${provider}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'connected', config }),
      })
      toast({ title: `${provider} saved`, description: 'Credentials stored' })
      setEditing(null); setFormValues({}); refresh()
    } catch (e) {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' })
    }
  }

  const testConnection = async (provider: string) => {
    setTesting(provider)
    try {
      const testEndpoint = CUSTOM_CONFIG[provider]?.testEndpoint
      if (!testEndpoint) {
        toast({ title: 'No test endpoint', description: 'This integration does not support connection testing.' })
        return
      }
      const body: Record<string, string> = {}
      for (const [k, v] of Object.entries(formValues)) {
        if (v) body[k] = v
      }
      const res = await api<{ connected: boolean; message: string; botUsername?: string; modelCount?: number; testResponse?: string }>(testEndpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      if (res.connected) {
        const desc = res.testResponse
          ? `${res.modelCount ?? 0} models · AI: "${res.testResponse.slice(0, 80)}"`
          : res.message
        toast({ title: '✓ Connected', description: desc })
        setEditing(null); setFormValues({}); refresh()
      } else {
        toast({ title: 'Failed', description: res.message, variant: 'destructive' })
      }
    } catch (e) {
      toast({ title: 'Test failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setTesting(null)
    }
  }

  const disconnect = async (provider: string) => {
    try {
      await api(`/api/integrations/${provider}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'disconnected', config: {} }),
      })
      toast({ title: `${provider} disconnected` })
      refresh()
    } catch (e) {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' })
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Integrations</h1>
        <p className="text-sm text-muted-foreground">
          {items.filter(i => i.status === 'connected').length} of {items.length} active · Most are free or have free tiers
        </p>
      </div>

      {/* Free tier banner */}
      <Card className="p-4 bg-emerald-500/5 border-emerald-500/30">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-500 mt-0.5 shrink-0" />
          <div className="text-sm">
            <div className="font-medium text-emerald-700 dark:text-emerald-400">100% Free integrations available</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              <strong>Telegram Bot</strong>, <strong>Mastodon</strong>, and <strong>Bluesky</strong> require no payment and have no usage limits. All social share URLs work without any setup.
            </div>
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-44" />)}</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {INTEGRATION_PROVIDERS.map((p) => {
            const row = items.find((i) => i.provider === p.id)
            const Icon = ICONS[p.id] ?? Plug
            const connected = row?.status === 'connected'
            const custom = CUSTOM_CONFIG[p.id]
            const isFree = ['telegram', 'mastodon', 'bluesky'].includes(p.id)
            return (
              <Card key={p.id} className="p-4 flex flex-col gap-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className={`rounded-lg p-2 ${connected ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold flex items-center gap-1.5">
                        {p.label}
                        {isFree && <Badge variant="outline" className="text-[9px] uppercase tracking-wide text-emerald-600 border-emerald-500/40">Free</Badge>}
                      </div>
                      <div className="text-xs text-muted-foreground">{p.description}</div>
                    </div>
                  </div>
                  <Switch checked={connected} onCheckedChange={() => connected ? disconnect(p.id) : startEdit(p.id, row?.config ?? {})} />
                </div>

                {connected && row?.lastSyncAt && (
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                    Last sync {formatRelative(row.lastSyncAt)}
                  </div>
                )}

                {editing === p.id && (
                  <div className="space-y-2 pt-2 border-t">
                    {custom?.fields.map((f) => (
                      <div key={f.key}>
                        <Label className="text-xs">{f.label}</Label>
                        {p.id === 'openai' && f.key === 'model' ? (
                          <Select value={formValues[f.key] ?? 'glm-4.5-flash'} onValueChange={(v) => setFormValues({ ...formValues, [f.key]: v })}>
                            <SelectTrigger className="h-9"><SelectValue placeholder="Select a model" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="glm-4.5-flash">GLM-4.5 Flash (fast, cheap, recommended)</SelectItem>
                              <SelectItem value="glm-4.5">GLM-4.5 (balanced)</SelectItem>
                              <SelectItem value="glm-5-turbo">GLM-5 Turbo (most capable GLM)</SelectItem>
                              <SelectItem value="gpt-4o-mini-2024-07-18">GPT-4o Mini (fast, cheap)</SelectItem>
                              <SelectItem value="gpt-4o">GPT-4o (capable)</SelectItem>
                              <SelectItem value="claude-sonnet-4-20250514">Claude Sonnet 4 (Anthropic)</SelectItem>
                              <SelectItem value="claude-opus-5">Claude Opus 5 (most capable)</SelectItem>
                              <SelectItem value="deepseek-v3-0324">DeepSeek V3</SelectItem>
                              <SelectItem value="deepseek-reasoner">DeepSeek Reasoner (chain-of-thought)</SelectItem>
                              <SelectItem value="llama-3-70b">Llama 3 70B (open source)</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Input
                            type={f.type ?? 'text'}
                            value={formValues[f.key] ?? ''}
                            onChange={(e) => setFormValues({ ...formValues, [f.key]: e.target.value })}
                            placeholder={f.placeholder}
                          />
                        )}
                        {f.help && <div className="text-[10px] text-muted-foreground mt-0.5">{f.help}</div>}
                      </div>
                    ))}

                    {custom?.helpText && (
                      <div className="text-[10px] text-muted-foreground bg-muted/40 p-2 rounded">
                        {custom.helpText}
                        {custom.helpLink && (
                          <a href={custom.helpLink} target="_blank" rel="noreferrer" className="ml-1 text-primary hover:underline inline-flex items-center gap-0.5">
                            Open <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                    )}

                    <div className="flex gap-2 pt-1">
                      {custom?.testEndpoint && (
                        <Button size="sm" variant="outline" onClick={() => testConnection(p.id)} disabled={testing === p.id} className="gap-1.5">
                          {testing === p.id ? <><Loader2 className="h-3 w-3 animate-spin" /> Testing...</> : 'Test connection'}
                        </Button>
                      )}
                      <Button size="sm" onClick={() => saveConfig(p.id)} className="ml-auto">Save</Button>
                      <Button size="sm" variant="ghost" onClick={() => { setEditing(null); setFormValues({}) }}>Cancel</Button>
                    </div>
                  </div>
                )}

                {connected && editing !== p.id && (
                  <Button variant="ghost" size="sm" className="justify-start text-xs" onClick={() => startEdit(p.id, row?.config ?? {})}>
                    Update credentials
                  </Button>
                )}

                {!connected && editing !== p.id && (
                  <Button variant="outline" size="sm" className="justify-start text-xs" onClick={() => startEdit(p.id, row?.config ?? {})}>
                    Configure
                  </Button>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
