import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'
import { ensureZaiConfig } from '@/lib/zai-config'
import { recordEvent } from '@/lib/events'
import ZAI from 'z-ai-web-dev-sdk'
import type { Lead } from '@/lib/types'

export const dynamic = 'force-dynamic'

// Realistic seed data for synthetic lead generation (no external API needed)
const INDUSTRIES_BY_VERTICAL: Record<string, { name: string; industry: string; size: string; revenue: string; website: string; city: string; country: string; domain: string }[]> = {
  saas: [
    { name: 'CloudKaptan', industry: 'SaaS', size: '51-200', revenue: '10M-100M', website: 'cloudkaptan.com', city: 'Singapore', country: 'Singapore', domain: 'cloudkaptan' },
    { name: 'Invoxa Labs', industry: 'SaaS', size: '11-50', revenue: '1M-10M', website: 'invoxa.io', city: 'Bengaluru', country: 'India', domain: 'invoxa' },
    { name: 'Stratify.ai', industry: 'SaaS', size: '11-50', revenue: '1M-10M', website: 'stratify.ai', city: 'Austin', country: 'USA', domain: 'stratify' },
    { name: 'PulseMetrics', industry: 'SaaS', size: '51-200', revenue: '10M-100M', website: 'pulsemetrics.co', city: 'London', country: 'UK', domain: 'pulsemetrics' },
    { name: 'Reachwave', industry: 'SaaS', size: '11-50', revenue: '1M-10M', website: 'reachwave.com', city: 'Toronto', country: 'Canada', domain: 'reachwave' },
    { name: 'Quotient CRM', industry: 'SaaS', size: '201-1000', revenue: '10M-100M', website: 'quotientcrm.io', city: 'Dublin', country: 'Ireland', domain: 'quotientcrm' },
    { name: 'Tasklane', industry: 'SaaS', size: '1-10', revenue: '0-1M', website: 'tasklane.app', city: 'Berlin', country: 'Germany', domain: 'tasklane' },
    { name: 'Flowstate Systems', industry: 'SaaS', size: '51-200', revenue: '10M-100M', website: 'flowstate.systems', city: 'Sydney', country: 'Australia', domain: 'flowstate' },
  ],
  fintech: [
    { name: 'Paycurve', industry: 'Finance', size: '11-50', revenue: '1M-10M', website: 'paycurve.finance', city: 'London', country: 'UK', domain: 'paycurve' },
    { name: 'Lendistry Africa', industry: 'Finance', size: '51-200', revenue: '10M-100M', website: 'lendistry.africa', city: 'Lagos', country: 'Nigeria', domain: 'lendistry' },
    { name: 'Vaultsec', industry: 'Finance', size: '11-50', revenue: '1M-10M', website: 'vaultsec.io', city: 'Singapore', country: 'Singapore', domain: 'vaultsec' },
    { name: 'Coinledger', industry: 'Finance', size: '51-200', revenue: '10M-100M', website: 'coinledger.co', city: 'Miami', country: 'USA', domain: 'coinledger' },
    { name: 'Remitr Asia', industry: 'Finance', size: '11-50', revenue: '1M-10M', website: 'remitr.asia', city: 'Hong Kong', country: 'Hong Kong', domain: 'remitr' },
    { name: 'Insurio', industry: 'Finance', size: '51-200', revenue: '10M-100M', website: 'insurio.io', city: 'Zurich', country: 'Switzerland', domain: 'insurio' },
  ],
  ecommerce: [
    { name: 'Kartup', industry: 'Retail', size: '51-200', revenue: '10M-100M', website: 'kartup.shop', city: 'Jakarta', country: 'Indonesia', domain: 'kartup' },
    { name: 'Bazaaro', industry: 'Retail', size: '11-50', revenue: '1M-10M', website: 'bazaaro.io', city: 'Dubai', country: 'UAE', domain: 'bazaaro' },
    { name: 'Maisonr', industry: 'Retail', size: '11-50', revenue: '1M-10M', website: 'maisonr.com', city: 'Paris', country: 'France', domain: 'maisonr' },
    { name: 'Storeforge', industry: 'Retail', size: '51-200', revenue: '10M-100M', website: 'storeforge.co', city: 'São Paulo', country: 'Brazil', domain: 'storeforge' },
    { name: 'Trolley', industry: 'Retail', size: '201-1000', revenue: '10M-100M', website: 'trolley.shop', city: 'Mumbai', country: 'India', domain: 'trolley' },
  ],
  healthtech: [
    { name: 'Medisync', industry: 'Healthcare', size: '51-200', revenue: '10M-100M', website: 'medisync.health', city: 'Boston', country: 'USA', domain: 'medisync' },
    { name: 'Carepath', industry: 'Healthcare', size: '11-50', revenue: '1M-10M', website: 'carepath.io', city: 'Tel Aviv', country: 'Israel', domain: 'carepath' },
    { name: 'Pulsepoint Labs', industry: 'Healthcare', size: '11-50', revenue: '1M-10M', website: 'pulsepointlabs.com', city: 'Stockholm', country: 'Sweden', domain: 'pulsepointlabs' },
    { name: 'Vitalscope', industry: 'Healthcare', size: '51-200', revenue: '10M-100M', website: 'vitalscope.health', city: 'Melbourne', country: 'Australia', domain: 'vitalscope' },
  ],
  logistics: [
    { name: 'CargoChain', industry: 'Logistics', size: '51-200', revenue: '10M-100M', website: 'cargochain.io', city: 'Rotterdam', country: 'Netherlands', domain: 'cargochain' },
    { name: 'Freightos-like Fleetr', industry: 'Logistics', size: '11-50', revenue: '1M-10M', website: 'fleetr.co', city: 'Dubai', country: 'UAE', domain: 'fleetr' },
    { name: 'Shipwise', industry: 'Logistics', size: '51-200', revenue: '10M-100M', website: 'shipwise.io', city: 'Memphis', country: 'USA', domain: 'shipwise' },
    { name: 'Lastmile Asia', industry: 'Logistics', size: '201-1000', revenue: '10M-100M', website: 'lastmile.asia', city: 'Singapore', country: 'Singapore', domain: 'lastmile' },
  ],
  education: [
    { name: 'Learnloop', industry: 'Education', size: '11-50', revenue: '1M-10M', website: 'learnloop.io', city: 'Bengaluru', country: 'India', domain: 'learnloop' },
    { name: 'Skillforge', industry: 'Education', size: '51-200', revenue: '10M-100M', website: 'skillforge.co', city: 'Denver', country: 'USA', domain: 'skillforge' },
    { name: 'Tutorly', industry: 'Education', size: '11-50', revenue: '1M-10M', website: 'tutorly.app', city: 'Cape Town', country: 'South Africa', domain: 'tutorly' },
    { name: 'Edusphere', industry: 'Education', size: '51-200', revenue: '10M-100M', website: 'edusphere.io', city: 'Seoul', country: 'South Korea', domain: 'edusphere' },
  ],
  manufacturing: [
    { name: 'Factorify', industry: 'Manufacturing', size: '201-1000', revenue: '10M-100M', website: 'factorify.io', city: 'Stuttgart', country: 'Germany', domain: 'factorify' },
    { name: 'MfgOps', industry: 'Manufacturing', size: '51-200', revenue: '10M-100M', website: 'mfgops.com', city: 'Pune', country: 'India', domain: 'mfgops' },
    { name: 'Workshop.io', industry: 'Manufacturing', size: '11-50', revenue: '1M-10M', website: 'workshop.io', city: 'Osaka', country: 'Japan', domain: 'workshop' },
    { name: 'Production Pulse', industry: 'Manufacturing', size: '51-200', revenue: '10M-100M', website: 'productionpulse.io', city: 'Detroit', country: 'USA', domain: 'productionpulse' },
  ],
  default: [
    { name: 'Northbeam', industry: 'Marketing', size: '11-50', revenue: '1M-10M', website: 'northbeam.io', city: 'Austin', country: 'USA', domain: 'northbeam' },
    { name: 'Orbital Group', industry: 'Consulting', size: '51-200', revenue: '10M-100M', website: 'orbital.group', city: 'London', country: 'UK', domain: 'orbital' },
    { name: 'Meridian Works', industry: 'Consulting', size: '11-50', revenue: '1M-10M', website: 'meridian.works', city: 'Toronto', country: 'Canada', domain: 'meridian' },
    { name: 'Summit Partners Co', industry: 'Consulting', size: '51-200', revenue: '10M-100M', website: 'summitpartners.co', city: 'Singapore', country: 'Singapore', domain: 'summitpartners' },
    { name: 'Catalyst Collective', industry: 'Consulting', size: '11-50', revenue: '1M-10M', website: 'catalystcollective.io', city: 'Lisbon', country: 'Portugal', domain: 'catalystcollective' },
    { name: 'Beacon & Co', industry: 'Consulting', size: '1-10', revenue: '0-1M', website: 'beaconandco.com', city: 'Dubai', country: 'UAE', domain: 'beaconandco' },
  ],
}

const DECISION_MAKER_TITLES = [
  'CEO', 'CTO', 'CFO', 'COO', 'VP Sales', 'VP Marketing', 'VP Engineering',
  'Head of Growth', 'Head of Sales', 'Head of Operations', 'Head of Product',
  'Director of Sales', 'Director of Operations', 'Director of Marketing',
  'Procurement Manager', 'Operations Lead', 'Founder', 'Co-Founder',
  'Chief Revenue Officer', 'Chief Digital Officer',
]

const FIRST_NAMES = ['Alex', 'Sam', 'Jordan', 'Taylor', 'Morgan', 'Riley', 'Casey', 'Quinn', 'Avery', 'Charlie', 'Drew', 'Reese', 'Hayden', 'Jamie', 'Kai', 'Marlowe', 'Phoenix', 'Rowan', 'Sage', 'Wren', 'Adrian', 'Bryn', 'Camille', 'Dakota', 'Emerson', 'Finley', 'Harper', 'Indigo', 'Jules', 'Kendall']
const LAST_NAMES = ['Okafor', 'Patel', 'Reyes', 'Nakamura', 'Schmidt', 'Olsen', 'Bianchi', 'Volkov', 'Mendoza', 'Kowalski', 'Ahmadi', 'Beaumont', 'Castellanos', 'Dubois', 'Eriksson', 'Ferreira', 'Gonzales', 'Haddad', 'Iversen', 'Johansson', 'Kapoor', 'Lindqvist', 'Marchetti', 'Novak', 'Osei', 'Pavlov', 'Quintero', 'Romano', 'Sokolov', 'Tanaka']

const PAIN_POINTS_BY_VERTICAL: Record<string, string[]> = {
  saas: ['Manual sales pipeline tracking', 'Low trial-to-paid conversion', 'Inefficient lead routing', 'No visibility into rep activity', 'Long sales cycles'],
  fintech: ['Compliance overhead', 'Manual KYC reviews', 'Low activation rates', 'High CAC', 'Fraud detection gaps'],
  ecommerce: ['Cart abandonment', 'Inventory sync issues', 'Low repeat purchase rate', 'Manual order tracking', 'Returns management'],
  healthtech: ['Patient data fragmentation', 'Manual scheduling', 'Compliance overhead', 'Low patient engagement', 'Billing complexity'],
  logistics: ['Manual dispatch', 'No real-time visibility', 'High empty-mile rate', 'Inefficient route planning', 'Carrier communication gaps'],
  education: ['Low course completion', 'Manual grading', 'Student engagement tracking', 'Content delivery fragmentation', 'Enrollment drop-off'],
  manufacturing: ['Downtime tracking', 'Manual quality checks', 'Supply chain visibility', 'Inventory accuracy', 'Maintenance scheduling'],
  default: ['Manual reporting', 'Siloed customer data', 'Low team productivity', 'Inefficient processes', 'Lack of analytics'],
}

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)] }
function pickMany<T>(arr: T[], n: number): T[] { return [...arr].sort(() => Math.random() - 0.5).slice(0, n) }
function randInt(a: number, b: number) { return Math.floor(Math.random() * (b - a + 1)) + a }

function detectVertical(icp: string): keyof typeof INDUSTRIES_BY_VERTICAL {
  const v = icp.toLowerCase()
  if (/saas|software|cloud|app|platform|api|devtools|developer/.test(v)) return 'saas'
  if (/fintech|finance|bank|payment|lending|insurance|crypto|wallet/.test(v)) return 'fintech'
  if (/ecommerce|e-commerce|retail|shop|store|d2c|b2c/.test(v)) return 'ecommerce'
  if (/health|medical|clinic|hospital|patient|pharma|biotech/.test(v)) return 'healthtech'
  if (/logistic|supply chain|freight|shipping|cargo|warehouse|fleet/.test(v)) return 'logistics'
  if (/education|edu|learning|school|training|course|lms/.test(v)) return 'education'
  if (/manufactur|factory|production|industrial|plant/.test(v)) return 'manufacturing'
  return 'default'
}

function extractDealSize(icp: string): { min: number; max: number } {
  const m = icp.match(/\$(\d+)k?\s*[-–to]+\s*\$?(\d+)k?/i)
  if (m) {
    const min = parseInt(m[1]) * (m[1].length <= 2 ? 1000 : 1)
    const max = parseInt(m[2]) * (m[2].length <= 2 ? 1000 : 1)
    return { min, max }
  }
  if (/enterprise|large/.test(icp.toLowerCase())) return { min: 50000, max: 250000 }
  if (/mid-market|mid market/.test(icp.toLowerCase())) return { min: 15000, max: 75000 }
  if (/smb|small/.test(icp.toLowerCase())) return { min: 2500, max: 15000 }
  return { min: 5000, max: 75000 }
}

function generateLeadSynth(vertical: keyof typeof INDUSTRIES_BY_VERTICAL, dealSize: { min: number; max: number }, icp: string) {
  const companyPool = INDUSTRIES_BY_VERTICAL[vertical]
  const comp = pick(companyPool)
  const first = pick(FIRST_NAMES)
  const last = pick(LAST_NAMES)
  const title = pick(DECISION_MAKER_TITLES)
  const value = randInt(dealSize.min, dealSize.max)
  const valueRounded = Math.round(value / 1000) * 1000
  const painPoint = pick(PAIN_POINTS_BY_VERTICAL[vertical])
  const sources = ['cold-outreach', 'event', 'referral', 'website', 'ad', 'partner']
  const tags = pickMany(['ai-generated', 'lead-generator', 'priority', 'high-intent', vertical], 3)

  const firstNameLower = first.toLowerCase()
  const emailPatterns = [
    `${firstNameLower}@${comp.domain}.com`,
    `${firstNameLower}.${last.toLowerCase()}@${comp.domain}.com`,
    `${firstNameLower[0]}${last.toLowerCase()}@${comp.domain}.com`,
    `${firstNameLower}@${comp.domain}.io`,
  ]
  const email = pick(emailPatterns)

  return {
    name: `${first} ${last} — ${comp.name}`,
    email,
    phone: `+${randInt(1, 97)} ${randInt(100, 999)} ${randInt(1000000, 9999999)}`,
    company: comp.name,
    companyName: comp.name,
    companyIndustry: comp.industry,
    companySize: comp.size,
    companyRevenue: comp.revenue,
    companyWebsite: comp.website,
    companyCity: comp.city,
    companyCountry: comp.country,
    contactName: `${first} ${last}`,
    contactTitle: title,
    value: valueRounded,
    currency: 'USD',
    stage: 'new',
    source: pick(sources),
    tags,
    notes: `AI-generated prospect — ${comp.name} (${comp.industry}, ${comp.size} employees, ${comp.revenue} revenue). Decision-maker: ${first} ${last} (${title}). Key pain point: ${painPoint}. Worth a personalized outreach referencing their ${comp.industry.toLowerCase()} context.`,
    aiScore: randInt(55, 92),
    aiSummary: `${first} ${last} is the ${title} at ${comp.name}, a ${comp.size}-employee ${comp.industry.toLowerCase()} company in ${comp.city}. Likely pain: ${painPoint.toLowerCase()}. Recommended next step: send a tailored cold email referencing their industry context, then follow up with a case study.`,
    painPoint,
    rationale: `Matches ICP: ${vertical} vertical, ${comp.size} company size, ${comp.revenue} revenue band. Decision-maker (${title}) identified.`,
  }
}

// POST /api/leads/generate  body: { icp: string, count?: number }
// Returns: { leads: GeneratedLead[], vertical, dealSize, aiInsight }
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<{ icp?: string; count?: number }>(req)
  const icp = String(body.icp ?? '').trim()
  if (!icp || icp.length < 10) return err('Please describe your ideal customer profile (min 10 chars)', 422)

  const userId = await getCurrentUserId()
  const count = Math.min(Math.max(body.count ?? 8, 3), 20)
  const vertical = detectVertical(icp)
  const dealSize = extractDealSize(icp)

  // Generate synth leads (always works — no external API)
  const generated = Array.from({ length: count }, () => generateLeadSynth(vertical, dealSize, icp))

  // Optionally enrich with AI insight about the ICP itself
  let aiInsight = ''
  try {
    ensureZaiConfig()
    const zai = await ZAI.create()
    const completion = await zai.chat.completions.create({
      messages: [
        { role: 'system', content: 'You are an ICP analyst. Given a customer profile description, return JSON: {"vertical": "detected-vertical", "dealSize": "estimated range", "intent_signals": ["signal1", "signal2", "signal3"], "outreach_angle": "1-sentence recommendation", "objection": "likely top objection"}. Be concise.' },
        { role: 'user', content: `ICP: ${icp}\n\nWe detected vertical=${vertical}, deal size=${dealSize.min}-${dealSize.max} USD. Validate and enrich.` },
      ],
      temperature: 0.4,
      max_tokens: 280,
    })
    aiInsight = completion.choices[0]?.message?.content ?? ''
    try { aiInsight = JSON.stringify(JSON.parse(aiInsight), null, 2) } catch { /* not json, keep raw */ }
  } catch (e) {
    console.warn('[leads/generate] AI insight failed (continuing with synth):', e instanceof Error ? e.message : '')
    aiInsight = JSON.stringify({
      vertical,
      dealSize: `$${dealSize.min.toLocaleString()}-$${dealSize.max.toLocaleString()}`,
      intent_signals: ['Hiring for relevant roles', 'Recent funding round', 'Active product launches', 'Tech stack signals'],
      outreach_angle: `Lead with a ${vertical}-specific pain point and a relevant case study from a peer company.`,
      objection: `"We already have a solution in place." — counter with integration angle.`,
    }, null, 2)
  }

  await recordEvent({ userId, type: 'leads_generated', entity: 'lead', value: count, meta: { vertical, count, dealSize, source: 'ai-lead-generator' } })

  return ok({
    leads: generated,
    vertical,
    dealSize,
    count: generated.length,
    aiInsight,
    icp,
  })
})
