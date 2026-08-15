// Seed the database with realistic CRM demo data.
// Run with: bun run /home/z/my-project/scripts/seed.ts
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

const FIRST_NAMES = ['Aisha', 'Bilal', 'Cyrus', 'Dania', 'Emran', 'Farah', 'Gohar', 'Hina', 'Imran', 'Jamal', 'Kiran', 'Luqman', 'Mehwish', 'Nabeel', 'Omar', 'Parveen', 'Qasim', 'Rabia', 'Sana', 'Tariq', 'Usman', 'Vania', 'Waseem', 'Xenia', 'Yasir', 'Zara']
const LAST_NAMES = ['Khan', 'Ahmed', 'Malik', 'Sheikh', 'Raza', 'Hussain', 'Akhtar', 'Iqbal', 'Butt', 'Cheema', 'Dar', 'Ehsan', 'Faruqi', 'Gilani', 'Hashmi', 'Jafri', 'Kazi', 'Lodhi', 'Mansoor', 'Noor', 'Qadir', 'Rizvi', 'Siddiqui', 'Tahir', 'Umar', 'Zaidi']
const COMPANIES = [
  { name: 'NovaCloud Systems', industry: 'SaaS', size: '51-200', revenue: '10M-100M', website: 'novacloud.io', city: 'Karachi', country: 'Pakistan' },
  { name: 'Quantum Logistics', industry: 'Logistics', size: '201-1000', revenue: '10M-100M', website: 'quantumlogistics.co', city: 'Lahore', country: 'Pakistan' },
  { name: 'Bloom Retail Group', industry: 'Retail', size: '1000+', revenue: '100M+', website: 'bloomretail.pk', city: 'Karachi', country: 'Pakistan' },
  { name: 'PixelForge Studio', industry: 'Media', size: '11-50', revenue: '1M-10M', website: 'pixelforge.studio', city: 'Islamabad', country: 'Pakistan' },
  { name: 'Meridian Health', industry: 'Healthcare', size: '201-1000', revenue: '10M-100M', website: 'meridianhealth.io', city: 'Lahore', country: 'Pakistan' },
  { name: 'CipherPay', industry: 'Finance', size: '11-50', revenue: '1M-10M', website: 'cipherpay.finance', city: 'Dubai', country: 'UAE' },
  { name: 'Helios Energy', industry: 'Energy', size: '201-1000', revenue: '10M-100M', website: 'heliosenergy.ae', city: 'Abu Dhabi', country: 'UAE' },
  { name: 'LearnSphere', industry: 'Education', size: '11-50', revenue: '1M-10M', website: 'learnsphere.io', city: 'Bengaluru', country: 'India' },
  { name: 'Atelier Maison', industry: 'Retail', size: '51-200', revenue: '1M-10M', website: 'ateliermaison.fr', city: 'Paris', country: 'France' },
  { name: 'Vertex Manufacturing', industry: 'Manufacturing', size: '201-1000', revenue: '10M-100M', website: 'vertexmfg.com', city: 'Mumbai', country: 'India' },
  { name: 'Skyline Realty', industry: 'Real Estate', size: '11-50', revenue: '1M-10M', website: 'skylinerealty.ae', city: 'Dubai', country: 'UAE' },
  { name: 'Orbit Marketing', industry: 'Marketing', size: '1-10', revenue: '0-1M', website: 'orbitmktg.com', city: 'Austin', country: 'USA' },
]
const STAGES = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost']
const SOURCES = ['website', 'referral', 'cold-outreach', 'event', 'ad', 'partner']
const TAGS_POOL = ['enterprise', 'smb', 'priority', 'inbound', 'demo-requested', 'pricing', 'trial', 'churned', 'expansion', 'high-value']
const TITLES = ['CEO', 'CTO', 'VP Sales', 'Head of Growth', 'Marketing Director', 'Operations Lead', 'Procurement Manager', 'Founder', 'COO', 'VP Engineering']

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)] }
function pickMany<T>(arr: T[], n: number): T[] { return [...arr].sort(() => Math.random() - 0.5).slice(0, n) }
function randInt(a: number, b: number) { return Math.floor(Math.random() * (b - a + 1)) + a }
function daysFromNow(d: number) { return new Date(Date.now() + d * 86400000) }
function daysAgo(d: number) { return new Date(Date.now() - d * 86400000) }

async function main() {
  console.log('Seeding Creed CRM...')

  const user = await db.user.upsert({
    where: { email: 'pbdigi@outlook.com' },
    create: { email: 'pbdigi@outlook.com', name: 'Bixx Demo', role: 'owner', title: 'Founder', phone: '+92 300 1234567', timezone: 'Asia/Karachi' },
    update: {},
  })

  for (const p of ['openai', 'telegram', 'resend', 'stripe', 'google', 'twilio', 'slack', 'mastodon', 'bluesky', 'hubspot', 'zapier']) {
    await db.integration.upsert({
      where: { provider: p },
      create: { provider: p, status: p === 'openai' ? 'connected' : 'disconnected', config: JSON.stringify(p === 'openai' ? { model: 'glm-4.6' } : {}) },
      update: {},
    })
  }

  const companies = []
  for (const c of COMPANIES) {
    const comp = await db.company.create({
      data: { ...c, address: `${randInt(10, 999)} Main Blvd`, ownerId: user.id, tags: JSON.stringify(pickMany(TAGS_POOL, randInt(1, 3))), description: `${c.name} is a leading ${c.industry.toLowerCase()} company.` },
    })
    companies.push(comp)
  }

  const contacts = []
  for (const comp of companies) {
    const n = randInt(2, 4)
    for (let i = 0; i < n; i++) {
      const first = pick(FIRST_NAMES)
      const last = pick(LAST_NAMES)
      const domain = comp.website?.replace('https://', '').split('.')[0]
      const c = await db.contact.create({
        data: {
          firstName: first,
          lastName: last,
          email: `${first.toLowerCase()}.${last.toLowerCase()}@${domain}.com`,
          phone: `+${randInt(1, 97)} ${randInt(100, 999)} ${randInt(1000000, 9999999)}`,
          title: pick(TITLES),
          companyId: comp.id,
          ownerId: user.id,
          source: pick(SOURCES),
          tags: JSON.stringify(pickMany(TAGS_POOL, randInt(0, 2))),
        },
      })
      contacts.push(c)
    }
  }

  const leads = []
  for (let i = 0; i < 60; i++) {
    const first = pick(FIRST_NAMES)
    const last = pick(LAST_NAMES)
    const comp = pick(companies)
    const contact = pick(contacts)
    const stage = STAGES[Math.min(STAGES.length - 1, Math.floor(Math.random() * STAGES.length))]
    const value = pick([5000, 12000, 25000, 48000, 75000, 120000, 250000, 500000])
    const probability = stage === 'won' ? 100 : stage === 'lost' ? 0 : randInt(10, 75)
    const domain = comp.website?.split('.')[0]
    const lead = await db.lead.create({
      data: {
        name: `${first} ${last} — ${comp.name}`,
        email: `${first.toLowerCase()}@${domain}.com`,
        phone: `+${randInt(1, 97)} ${randInt(100, 999)} ${randInt(1000000, 9999999)}`,
        company: comp.name,
        companyId: comp.id,
        contactId: Math.random() > 0.4 ? contact.id : null,
        status: stage,
        stage,
        value,
        currency: 'USD',
        probability,
        source: pick(SOURCES),
        ownerId: user.id,
        assigneeId: Math.random() > 0.7 ? user.id : null,
        expectedCloseDate: Math.random() > 0.4 ? daysFromNow(randInt(-5, 90)) : null,
        tags: JSON.stringify(pickMany(TAGS_POOL, randInt(1, 3))),
        notes: Math.random() > 0.6 ? 'Initial conversation went well. Customer is evaluating vendors.' : null,
        aiScore: randInt(35, 95),
        aiSummary: Math.random() > 0.5 ? 'High-intent lead. Recommended next step: schedule technical demo.' : null,
        createdAt: daysAgo(randInt(1, 60)),
      },
    })
    leads.push(lead)
  }

  const campaignData = [
    { name: 'Q4 Enterprise Outreach', channel: 'email', status: 'active', budget: 5000, spent: 2300 },
    { name: 'Black Friday SMB Push', channel: 'multi', status: 'completed', budget: 12000, spent: 11800 },
    { name: 'Webinar Series — AI in Sales', channel: 'email', status: 'active', budget: 3500, spent: 800 },
    { name: 'WhatsApp Follow-ups Pilot', channel: 'whatsapp', status: 'paused', budget: 800, spent: 240 },
    { name: 'Retargeting — Pricing Page', channel: 'social', status: 'active', budget: 6000, spent: 4100 },
  ]
  for (const c of campaignData) {
    await db.campaign.create({
      data: {
        ...c,
        description: `${c.name} — multi-touch campaign targeting mid-market accounts.`,
        ownerId: user.id,
        startDate: daysAgo(randInt(10, 45)),
        endDate: Math.random() > 0.5 ? daysFromNow(randInt(7, 30)) : null,
      },
    })
  }

  for (const lead of leads.slice(0, 30)) {
    await db.followUp.create({
      data: {
        leadId: lead.id,
        contactId: lead.contactId,
        ownerId: user.id,
        type: pick(['call', 'email', 'meeting', 'task', 'note']),
        title: pick(['Discovery call with decision-maker', 'Send pricing proposal', 'Schedule technical demo', 'Follow up on PO', 'Check in after trial', 'Quarterly business review']),
        body: 'Discuss pain points and timeline. Confirm budget authority.',
        dueAt: Math.random() > 0.5 ? daysFromNow(randInt(-3, 14)) : daysAgo(randInt(1, 10)),
        completedAt: Math.random() > 0.5 ? daysAgo(randInt(0, 5)) : null,
        status: Math.random() > 0.5 ? 'done' : 'pending',
      },
    })
  }

  for (let i = 0; i < 20; i++) {
    const lead = pick(leads)
    await db.task.create({
      data: {
        title: pick(['Prepare demo deck', 'Update CRM fields', 'Send contract', 'Sync with SE', 'Escalate to leadership', 'Generate quote']),
        body: 'Follow up after the discovery call.',
        leadId: lead.id,
        ownerId: user.id,
        priority: pick(['low', 'medium', 'high', 'urgent']),
        status: pick(['todo', 'in_progress', 'done', 'blocked']),
        dueAt: daysFromNow(randInt(-2, 14)),
      },
    })
  }

  const templates = [
    { name: 'Cold Intro', category: 'email', subject: 'Quick question, {{first_name}}', body: 'Hi {{first_name}},\n\nI noticed {{company}} is scaling its sales team. We help companies like yours close 30% faster with our CRM. Open to a 15-min call next week?\n\nBest,\n{{sender_name}}', variables: JSON.stringify(['first_name', 'company', 'sender_name']) },
    { name: 'Demo Follow-up', category: 'email', subject: 'Thanks for your time, {{first_name}}', body: 'Hi {{first_name}},\n\nGreat chatting today. As discussed, attached is the pricing for {{company}}. Happy to answer any questions.\n\nBest,\n{{sender_name}}', variables: JSON.stringify(['first_name', 'company', 'sender_name']) },
    { name: 'Quote Reminder', category: 'sms', subject: null, body: 'Hi {{first_name}}, just checking in on the quote we sent. Any questions? Reply STOP to opt out.', variables: JSON.stringify(['first_name']) },
    { name: 'Discovery Call Script', category: 'call_script', subject: null, body: '1. Confirm attendees\n2. Recap previous context\n3. Current pain points\n4. Decision process\n5. Budget range\n6. Timeline\n7. Next steps', variables: JSON.stringify([]) },
    { name: 'Proposal v3', category: 'proposal', subject: 'Proposal for {{company}}', body: 'Executive Summary, Problem Statement, Proposed Solution, Pricing, Timeline, Terms.', variables: JSON.stringify(['company']) },
  ]
  for (const t of templates) {
    await db.template.create({ data: { ...t, createdBy: user.id } })
  }

  for (let i = 0; i < 25; i++) {
    const c = pick(contacts)
    await db.emailLog.create({
      data: {
        to: c.email ?? 'unknown@example.com',
        from: 'team@creed-bixx.vercel.app',
        subject: pick(['Quick question', 'Following up', 'Your demo is scheduled', 'Pricing for your team', 'Q4 update']),
        body: 'Email body content...',
        status: pick(['sent', 'delivered', 'opened', 'clicked', 'bounced']),
        provider: 'resend',
        contactId: c.id,
        userId: user.id,
        sentAt: daysAgo(randInt(0, 20)),
        openedAt: Math.random() > 0.5 ? daysAgo(randInt(0, 15)) : null,
      },
    })
  }

  for (const lead of leads.filter(l => l.stage === 'won').slice(0, 12)) {
    await db.payment.create({
      data: {
        leadId: lead.id,
        userId: user.id,
        amount: lead.value,
        currency: 'USD',
        status: 'succeeded',
        provider: 'stripe',
        providerPaymentId: `pi_${Math.random().toString(36).slice(2, 12)}`,
        invoiceUrl: `https://invoice.stripe.com/i/${Math.random().toString(36).slice(2, 14)}`,
        description: `Payment for ${lead.name}`,
      },
    })
  }

  for (let i = 0; i < 12; i++) {
    const c = pick(contacts)
    const start = daysFromNow(randInt(-3, 14))
    start.setHours(randInt(9, 17), 0, 0, 0)
    const end = new Date(start.getTime() + 30 * 60 * 1000)
    await db.calendarEvent.create({
      data: {
        title: pick(['Discovery Call', 'Demo Session', 'Proposal Review', 'QBR', 'Technical Sync']),
        description: 'Scheduled via Creed CRM',
        startAt: start,
        endAt: end,
        location: 'Google Meet',
        meetUrl: `https://meet.google.com/${Math.random().toString(36).slice(2, 5)}-${Math.random().toString(36).slice(2, 5)}-${Math.random().toString(36).slice(2, 5)}`,
        contactId: c.id,
        userId: user.id,
        source: pick(['manual', 'google']),
      },
    })
  }

  for (const lead of leads) {
    await db.analyticsEvent.create({
      data: { type: 'lead_created', entity: 'lead', entityId: lead.id, userId: user.id, value: lead.value, meta: JSON.stringify({ stage: lead.stage, source: lead.source }), createdAt: lead.createdAt },
    })
    if (lead.stage === 'won') {
      await db.analyticsEvent.create({
        data: { type: 'deal_won', entity: 'lead', entityId: lead.id, userId: user.id, value: lead.value, meta: JSON.stringify({ value: lead.value }), createdAt: daysAgo(randInt(0, 10)) },
      })
    }
  }

  for (let i = 0; i < 15; i++) {
    await db.auditLog.create({
      data: {
        userId: user.id,
        action: pick(['create', 'update', 'delete', 'login']),
        entity: pick(['lead', 'contact', 'campaign', 'payment']),
        entityId: pick(leads).id,
        createdAt: daysAgo(randInt(0, 14)),
      },
    })
  }

  for (let i = 0; i < 8; i++) {
    await db.notification.create({
      data: {
        userId: user.id,
        type: pick(['info', 'success', 'warning']),
        title: pick(['New lead assigned', 'Follow-up due in 1h', 'Payment received', 'Campaign completed', 'AI summary ready']),
        body: 'Tap to view details.',
        read: Math.random() > 0.6,
        createdAt: daysAgo(randInt(0, 3)),
      },
    })
  }

  await db.webhook.create({ data: { url: 'https://hooks.zapier.com/hooks/catch/123456/abc', event: 'lead.created', active: true, lastStatus: 200, lastFiredAt: daysAgo(1) } })
  await db.webhook.create({ data: { url: 'https://hooks.slack.com/services/T0/B0/X', event: 'deal.won', active: true, lastStatus: 200, lastFiredAt: daysAgo(2) } })

  console.log('Done. Counts:', {
    users: await db.user.count(),
    companies: await db.company.count(),
    contacts: await db.contact.count(),
    leads: await db.lead.count(),
    campaigns: await db.campaign.count(),
    followups: await db.followUp.count(),
    tasks: await db.task.count(),
    templates: await db.template.count(),
    emails: await db.emailLog.count(),
    payments: await db.payment.count(),
    events: await db.calendarEvent.count(),
    audit: await db.auditLog.count(),
    notifications: await db.notification.count(),
    webhooks: await db.webhook.count(),
    integrations: await db.integration.count(),
  })
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1) })
