# Creed CRM v2

> AI-native sales operating system — built with Next.js 16, React 19, Tailwind CSS 4, Prisma, and the Z.AI SDK (GLM-4.6).

**Live demo:** [creed-bixx.vercel.app](https://creed-bixx.vercel.app)

## Features

### Core CRM
- **Dashboard** — KPIs, pipeline chart, trend chart, source chart, activity feed
- **Leads** — full CRUD with filters, search, AI scoring, lead detail view with tabs (activity, follow-ups, tasks, payments)
- **Lead Generator** — describe your ICP in plain English, AI generates 3-20 realistic prospects with company intel, decision-maker contacts, pain points, and AI scores; bulk import to CRM with one click
- **Pipeline** — kanban view of leads by stage
- **Forecast** — weighted pipeline, 90-day revenue projection, lead velocity, win rate by source, AI insights
- **Contacts** — searchable contact cards
- **Companies** — accounts with industry/size/revenue filters
- **Campaigns** — multi-channel campaign tracker
- **Follow-ups** — schedule and track calls/emails/meetings
- **Templates** — reusable email/SMS/call-script templates with variables
- **Analytics** — funnel analysis, conversion rates, revenue metrics
- **Import / Export** — CSV/JSON bulk import and export

### Advanced Integrations
- **AI Assistant** — chat with GLM-4.6 for drafts, scoring, summaries, next-best-actions
- **AI Lead Scoring** — automatic 0-100 score with reasoning
- **AI Lead Summary** — context-aware 4-bullet summary
- **Telegram Bot** (free) — auto-notifies on new leads, won deals, payments
- **Email** (Resend-ready) — transactional email with delivery tracking
- **Payments** (Stripe-ready) — checkout URL generation, invoice tracking
- **Calendar** — scheduling with Google Meet link generation
- **Webhooks** — outbound to Zapier/Slack/Make on 8+ event types
- **Social Share** — share leads to Twitter/X, LinkedIn, Facebook, WhatsApp, Telegram, Reddit, Mastodon, Bluesky, Email (free; direct posting for Mastodon + Bluesky)
- **Audit Log** — every create/update/delete captured
- **11 Integration Cards** — OpenAI, Telegram, Resend, Stripe, Google, Twilio, Slack, Mastodon, Bluesky, HubSpot, Zapier

## Tech Stack

- **Framework:** Next.js 16.3 with App Router (Turbopack)
- **Language:** TypeScript 5
- **UI:** Tailwind CSS 4 + shadcn/ui (New York) + Lucide icons
- **Database:** Prisma 6 with SQLite (bundled seed DB for serverless)
- **AI:** z-ai-web-dev-sdk (GLM-4.6)
- **Auth:** Single-user demo session (swap with NextAuth.js for production)
- **Deployment:** Vercel

## Project Structure

```
├── prisma/
│   └── schema.prisma           # 14 models: User, Lead, Contact, Company, Campaign, FollowUp, Task, Template, AiThread, AiMessage, EmailLog, Payment, CalendarEvent, Webhook, Integration, AuditLog, Notification, AnalyticsEvent
├── src/
│   ├── app/
│   │   ├── api/                # 28 API routes
│   │   │   ├── leads/          # CRUD + generate + generate/import
│   │   │   ├── pipeline/       # kanban data
│   │   │   ├── forecast/       # revenue projection
│   │   │   ├── ai/             # chat, lead-score, summarize
│   │   │   ├── integrations/   # list + [provider] + telegram/test
│   │   │   ├── social/         # share (Mastodon + Bluesky direct post)
│   │   │   ├── dashboard/      # aggregates
│   │   │   └── ...              # contacts, companies, campaigns, followups, tasks, templates, emails, payments, calendar, webhooks, audit, users, activity, settings, export, notifications
│   │   ├── layout.tsx          # root layout with ThemeProvider
│   │   ├── page.tsx            # SPA-style view router
│   │   └── globals.css         # Tailwind 4 theme (light + dark)
│   ├── components/
│   │   ├── layout/             # sidebar + topbar
│   │   ├── views/              # 18 view components
│   │   ├── common/             # charts, share-modal
│   │   ├── ui/                 # shadcn/ui components
│   │   ├── router.tsx          # client-side view router
│   │   └── theme-provider.tsx  # next-themes wrapper
│   ├── lib/
│   │   ├── db.ts               # Prisma client with serverless bootstrap
│   │   ├── session.ts          # demo user + audit helper
│   │   ├── crm.ts              # constants + helpers
│   │   ├── types.ts            # shared TypeScript types
│   │   ├── api.ts              # response wrappers
│   │   ├── api-client.ts       # fetch wrapper
│   │   ├── events.ts           # webhook + telegram auto-fire
│   │   ├── telegram.ts         # Telegram Bot API helper
│   │   ├── zai-config.ts       # Z.AI SDK config bundler
│   │   ├── serialize.ts        # JSON helpers
│   │   └── seed-db.ts          # base64 bundled seed DB (auto-generated)
│   └── hooks/                  # use-toast, use-mobile
├── db/
│   └── seed.db                 # SQLite seed DB (bundled with deployment)
├── scripts/
│   ├── seed.ts                 # seed script (run once locally)
│   ├── build-seed-db.ts        # regenerates src/lib/seed-db.ts from db/seed.db
│   ├── deploy_vercel.py        # Vercel API deployment script
│   └── healthcheck.py          # comprehensive endpoint test
├── prisma/schema.prisma
├── next.config.ts
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── .env.example
```

## Local Development

```bash
# Install dependencies
bun install

# Set up the database
cp .env.example .env
bun run db:push         # create SQLite schema
bun run scripts/seed.ts # populate demo data

# Start dev server
bun run dev             # http://localhost:3000
```

## Deployment

### Option 1: Vercel Dashboard (recommended)
1. Fork this repo to your GitHub
2. Import at [vercel.com/new](https://vercel.com/new)
3. Framework preset: **Next.js** (auto-detected)
4. Add env var: `DATABASE_URL=file:/tmp/creed.db`
5. Deploy

### Option 2: Vercel API (script)
```bash
python3 scripts/deploy_vercel.py
```
Requires `VERCEL_TOKEN` env var (or hardcode in the script). The script uploads all files via `POST /v3/files` with `x-vercel-digest` headers, then creates a deployment with `framework=nextjs`.

## Configuration

### Telegram Bot (free, ~2 min setup)
1. Open [@BotFather](https://t.me/BotFather) → `/newbot` → get bot token
2. Open [@userinfobot](https://t.me/userinfobot) → get your chat ID
3. Send `/start` to your new bot
4. In Creed CRM → Integrations → Telegram Bot → Configure → paste token + chat ID → Test connection
5. Now every new lead, won deal, and payment auto-notifies you on Telegram

### Mastodon (free, direct posting)
1. Go to your Mastodon instance → Settings → Development → New Application
2. Grant `write:statuses` scope
3. Copy the access token
4. In Creed CRM → Integrations → Mastodon → Configure → enter instance URL + access token

### Bluesky (free, direct posting)
1. Go to [bsky.app/settings/app-passwords](https://bsky.app/settings/app-passwords)
2. Create an app password (not your main password)
3. In Creed CRM → Integrations → Bluesky → Configure → enter handle + app password

### Stripe (test mode is free)
1. Go to [dashboard.stripe.com/apikeys](https://dashboard.stripe.com/apikeys)
2. Copy the secret key (use `sk_test_...` for test mode)
3. Set `STRIPE_SECRET_KEY` env var on Vercel

### Resend (free tier: 3,000 emails/month)
1. Go to [resend.com/api-keys](https://resend.com/api-keys)
2. Create an API key
3. Set `RESEND_API_KEY` env var on Vercel

## API Reference

All endpoints return `{ ok: boolean, data?: T, error?: string }`.

### Read
- `GET /api/dashboard` — KPIs, charts, activity feed
- `GET /api/forecast` — weighted pipeline, 90-day projection, insights
- `GET /api/leads?stage=&source=&q=&sort=` — filter + search leads
- `GET /api/leads/:id` — lead detail with relations
- `GET /api/pipeline` — kanban data
- `GET /api/contacts`, `/api/companies`, `/api/campaigns`, `/api/followups`, `/api/tasks`, `/api/templates`
- `GET /api/emails`, `/api/payments`, `/api/calendar`
- `GET /api/integrations`, `/api/webhooks`, `/api/audit`, `/api/users`, `/api/activity`, `/api/settings`, `/api/notifications`

### Write
- `POST /api/leads` — create lead (fires webhook + Telegram)
- `PATCH /api/leads/:id` — update lead (auto-fires `deal.won` / `deal.lost` on stage change)
- `DELETE /api/leads/:id`
- `POST /api/leads/generate` — AI lead generation from ICP
- `POST /api/leads/generate/import` — bulk import generated leads
- `POST /api/ai/chat` — chat with GLM-4.6
- `POST /api/ai/lead-score` — score a lead 0-100
- `POST /api/ai/summarize` — generate lead summary
- `POST /api/integrations/telegram/test` — test Telegram bot
- `PATCH /api/integrations/:provider` — upsert integration config
- `POST /api/social/share` — direct post to Mastodon/Bluesky
- `POST /api/emails/send` — send email (Resend if configured, else simulated)
- `POST /api/payments/checkout` — create Stripe checkout (or simulated)
- `POST /api/calendar/create` — schedule event
- `POST /api/webhooks` — register outbound webhook
- `POST /api/export` — export CSV/JSON
- `POST /api/export/import` — bulk import CSV/JSON

## Tech Notes

- **Serverless SQLite:** On Vercel, the filesystem is read-only except `/tmp`. The seed DB is bundled as base64 in `src/lib/seed-db.ts` and decoded to `/tmp/creed.db` on first cold start via a Prisma `$extends` query interceptor. For production use, swap to Turso (libSQL) or Neon Postgres by changing `DATABASE_URL`.
- **AI on Vercel:** The bundled Z.AI sandbox token only works in dev. On Vercel, AI chat returns a graceful fallback message; AI lead-scoring and summarize use heuristic fallbacks. Set `OPENAI_API_KEY` or `ZAI_API_KEY` as a Vercel env var to enable full AI chat.
- **Auto-fire events:** Every `lead.created`, `deal.won`, `deal.lost`, `email.sent`, `payment.created`, `payment.succeeded` event fires outbound webhooks AND sends a Telegram message (if configured) — no extra code needed in routes.

## License

Private project. All rights reserved.

---

Built with [Z.ai](https://z.ai) · [Next.js](https://nextjs.org) · [Prisma](https://prisma.io) · [shadcn/ui](https://ui.shadcn.com)
