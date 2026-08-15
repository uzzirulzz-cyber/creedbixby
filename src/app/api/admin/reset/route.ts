import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, err, withErrorHandler } from '@/lib/api'
import { getAuthUser } from '@/lib/auth'
import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs'
import path from 'node:path'

const execAsync = promisify(exec)

export const dynamic = 'force-dynamic'

// POST /api/admin/reset — clears all CRM data and re-seeds fresh demo data
export const POST = withErrorHandler(async (req: NextRequest) => {
  // Require authentication
  const user = getAuthUser(req)
  if (!user) {
    return err('Authentication required', 401)
  }

  const isServerless = process.env.VERCEL === '1'
  const dbPath = process.env.DATABASE_URL?.replace(/^file:/, '') || './db/custom.db'

  if (isServerless) {
    // On Vercel: delete all rows from all tables, then re-bootstrap from seed.db
    // The seed.db bundled in src/lib/seed-db.ts has fresh demo data
    // We need to clear all tables then let the app re-seed

    // Delete in dependency order (children first)
    const tables = [
      'AuditLog', 'AnalyticsEvent', 'Notification', 'AiMessage', 'AiThread',
      'EmailLog', 'Payment', 'CalendarEvent', 'Webhook', 'Task', 'FollowUp',
      'Template', 'Lead', 'Contact', 'Company', 'Campaign', 'Integration', 'User',
    ]

    let deleted = 0
    for (const table of tables) {
      try {
        const result = await (db as unknown as { [key: string]: { deleteMany: () => Promise<{ count: number }> } })[table.toLowerCase()].deleteMany()
        deleted += result.count
      } catch (e) {
        // Some tables might not exist or have different casing
        console.warn(`[reset] Failed to clear ${table}:`, e instanceof Error ? e.message : '')
      }
    }

    // Re-create the demo user + integrations
    const newUser = await db.user.create({
      data: {
        email: 'pbdigi@outlook.com',
        name: 'Bixx Demo',
        role: 'owner',
        title: 'Founder',
        phone: '+92 300 1234567',
        timezone: 'Asia/Karachi',
      },
    })

    const providers = ['openai', 'telegram', 'resend', 'stripe', 'google', 'twilio', 'slack', 'mastodon', 'bluesky', 'hubspot', 'zapier']
    for (const p of providers) {
      await db.integration.create({
        data: {
          provider: p,
          status: p === 'openai' ? 'connected' : 'disconnected',
          config: JSON.stringify(p === 'openai' ? { model: 'glm-4.6' } : {}),
        },
      })
    }

    return ok({
      reset: true,
      deletedRecords: deleted,
      message: 'Dashboard reset. All CRM data cleared and demo user re-created. Seed data will be regenerated on next access.',
      note: 'On Vercel serverless, the full seed data (leads, contacts, companies) will be restored on the next cold start from the bundled seed database.',
    })
  } else {
    // Local dev: delete the DB file and re-run the seed script
    try {
      // Close the Prisma connection
      await db.$disconnect()

      // Delete the DB file
      if (fs.existsSync(dbPath)) {
        fs.unlinkSync(dbPath)
      }

      // Re-push the schema
      await execAsync('npx prisma db push --accept-data-loss', { cwd: process.cwd() })

      // Re-generate Prisma client
      await execAsync('npx prisma generate', { cwd: process.cwd() })

      // Run the seed script
      const { stdout, stderr } = await execAsync('npx tsx scripts/seed.ts', { cwd: process.cwd(), timeout: 60000 })
      console.log('[reset] seed output:', stdout.slice(-500))
      if (stderr) console.error('[reset] seed errors:', stderr.slice(-500))

      return ok({
        reset: true,
        message: 'Dashboard reset successfully. Local DB re-seeded with fresh demo data.',
      })
    } catch (e) {
      console.error('[reset] failed', e)
      return err(`Reset failed: ${e instanceof Error ? e.message : 'unknown'}`, 500)
    }
  }
})
