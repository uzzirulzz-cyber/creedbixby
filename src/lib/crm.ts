// Creed CRM — central constants, stages, helpers.

export const LEAD_STAGES = [
  { id: 'new', label: 'New', color: 'bg-slate-500', probability: 10 },
  { id: 'contacted', label: 'Contacted', color: 'bg-sky-500', probability: 25 },
  { id: 'qualified', label: 'Qualified', color: 'bg-cyan-500', probability: 40 },
  { id: 'proposal', label: 'Proposal', color: 'bg-amber-500', probability: 60 },
  { id: 'negotiation', label: 'Negotiation', color: 'bg-orange-500', probability: 75 },
  { id: 'won', label: 'Won', color: 'bg-emerald-500', probability: 100 },
  { id: 'lost', label: 'Lost', color: 'bg-rose-500', probability: 0 },
] as const

export const LEAD_SOURCES = [
  'website', 'referral', 'cold-outreach', 'event', 'ad', 'partner', 'other'
] as const

export const CAMPAIGN_CHANNELS = [
  'email', 'sms', 'whatsapp', 'social', 'multi'
] as const

export const TASK_PRIORITIES = [
  { id: 'low', label: 'Low', color: 'text-slate-500' },
  { id: 'medium', label: 'Medium', color: 'text-sky-500' },
  { id: 'high', label: 'High', color: 'text-amber-500' },
  { id: 'urgent', label: 'Urgent', color: 'text-rose-500' },
] as const

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'PKR', 'AED', 'INR'] as const

export const INDUSTRIES = [
  'Technology', 'SaaS', 'Finance', 'Healthcare', 'Education', 'Retail',
  'Manufacturing', 'Real Estate', 'Marketing', 'Consulting', 'Logistics',
  'Hospitality', 'Media', 'Energy', 'Government', 'Non-profit', 'Other'
] as const

export const COMPANY_SIZES = ['1-10', '11-50', '51-200', '201-1000', '1000+'] as const
export const REVENUE_BUCKETS = ['0-1M', '1M-10M', '10M-100M', '100M+'] as const

export const INTEGRATION_PROVIDERS = [
  { id: 'openai', label: 'OpenAI / Z.AI', description: 'GPT-4 / GLM-4.6 for AI Assistant', icon: 'sparkles' },
  { id: 'telegram', label: 'Telegram Bot', description: 'Free bot notifications — new leads, deals, payments', icon: 'send' },
  { id: 'resend', label: 'Resend', description: 'Transactional email delivery', icon: 'mail' },
  { id: 'stripe', label: 'Stripe', description: 'Payments, invoices, customer portal', icon: 'credit-card' },
  { id: 'google', label: 'Google Workspace', description: 'Calendar, Meet, Gmail sync', icon: 'calendar' },
  { id: 'twilio', label: 'Twilio', description: 'SMS and WhatsApp Business API', icon: 'message' },
  { id: 'slack', label: 'Slack', description: 'Channel notifications + slash commands', icon: 'hash' },
  { id: 'mastodon', label: 'Mastodon', description: 'Free federated social posting', icon: 'globe' },
  { id: 'bluesky', label: 'Bluesky', description: 'Free social posting (AT Protocol)', icon: 'cloud' },
  { id: 'hubspot', label: 'HubSpot', description: 'Two-way contact + deal sync', icon: 'users' },
  { id: 'zapier', label: 'Zapier / Make', description: 'Connect to 5000+ apps via webhooks', icon: 'plug' },
] as const

// Social platforms for share modal — all free, no API key needed for URL-scheme sharing
export const SOCIAL_PLATFORMS = [
  { id: 'twitter', label: 'Twitter / X', icon: 'twitter', color: 'bg-black text-white', shareUrl: (text: string, url?: string) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}${url ? `&url=${encodeURIComponent(url)}` : ''}` },
  { id: 'linkedin', label: 'LinkedIn', icon: 'linkedin', color: 'bg-[#0A66C2] text-white', shareUrl: (text: string, url?: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url ?? '')}&summary=${encodeURIComponent(text)}` },
  { id: 'facebook', label: 'Facebook', icon: 'facebook', color: 'bg-[#1877F2] text-white', shareUrl: (text: string, url?: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url ?? '')}&quote=${encodeURIComponent(text)}` },
  { id: 'whatsapp', label: 'WhatsApp', icon: 'whatsapp', color: 'bg-[#25D366] text-white', shareUrl: (text: string, url?: string) => `https://wa.me/?text=${encodeURIComponent(`${text}${url ? ` ${url}` : ''}`)}` },
  { id: 'telegram', label: 'Telegram', icon: 'telegram', color: 'bg-[#0088cc] text-white', shareUrl: (text: string, url?: string) => `https://t.me/share/url?url=${encodeURIComponent(url ?? '')}&text=${encodeURIComponent(text)}` },
  { id: 'reddit', label: 'Reddit', icon: 'reddit', color: 'bg-[#FF4500] text-white', shareUrl: (text: string, url?: string) => `https://www.reddit.com/submit?url=${encodeURIComponent(url ?? '')}&title=${encodeURIComponent(text)}` },
  { id: 'mastodon', label: 'Mastodon', icon: 'mastodon', color: 'bg-[#6364FF] text-white', shareUrl: (text: string, url?: string) => `https://toot.kytta.dev/?text=${encodeURIComponent(`${text}${url ? ` ${url}` : ''}`)}` },
  { id: 'bluesky', label: 'Bluesky', icon: 'bluesky', color: 'bg-[#0285FF] text-white', shareUrl: (text: string, url?: string) => `https://bsky.app/intent/compose?text=${encodeURIComponent(`${text}${url ? ` ${url}` : ''}`)}` },
  { id: 'email', label: 'Email', icon: 'mail', color: 'bg-muted text-foreground', shareUrl: (text: string, url?: string) => `mailto:?subject=${encodeURIComponent('Check this out')}&body=${encodeURIComponent(`${text}${url ? `\n\n${url}` : ''}`)}` },
] as const

// helpers
export function parseTags(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const v = JSON.parse(raw)
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)
  } catch {
    return `${currency} ${amount.toLocaleString()}`
  }
}

export function formatRelative(iso: string | Date | null): string {
  if (!iso) return '—'
  const d = typeof iso === 'string' ? new Date(iso) : iso
  const diff = Date.now() - d.getTime()
  const sec = Math.floor(diff / 1000)
  if (sec < 60) return 'just now'
  const min = Math.floor(sec / 60)
  if (min < 60) return `${min}m ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h ago`
  const day = Math.floor(hr / 24)
  if (day < 7) return `${day}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function initials(name?: string | null): string {
  if (!name) return '?'
  return name.split(/\s+/).slice(0, 2).map(s => s[0]?.toUpperCase() ?? '').join('') || '?'
}

export function stageColor(stage: string): string {
  return LEAD_STAGES.find(s => s.id === stage)?.color ?? 'bg-slate-400'
}

export function stageLabel(stage: string): string {
  return LEAD_STAGES.find(s => s.id === stage)?.label ?? stage
}

export function statusProbability(stage: string): number {
  return LEAD_STAGES.find(s => s.id === stage)?.probability ?? 0
}
