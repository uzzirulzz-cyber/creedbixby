import { PrismaClient } from '@prisma/client'
import fs from 'node:fs'
import path from 'node:path'
import { SEED_DB_BASE64 } from '@/lib/seed-db'

// On Vercel (and other serverless runtimes), the filesystem is read-only except /tmp.
// We bundle the seed SQLite DB as base64 in src/lib/seed-db.ts and decode + write
// it to /tmp on first cold start.

const isServerless = process.env.VERCEL === '1' || !!process.env.DATABASE_URL?.startsWith('file:/tmp')

function databasePath(): string {
  const url = process.env.DATABASE_URL ?? 'file:./db/custom.db'
  return url.replace(/^file:/, '')
}

function bootstrapIfServerless() {
  if (!isServerless) return
  const dbPath = databasePath()
  if (fs.existsSync(dbPath) && fs.statSync(dbPath).size > 0) return
  try {
    const buf = Buffer.from(SEED_DB_BASE64, 'base64')
    fs.mkdirSync(path.dirname(dbPath), { recursive: true })
    fs.writeFileSync(dbPath, buf)
    console.log(`[db] Bootstrapped ${dbPath} (${(buf.length / 1024).toFixed(1)}KB) from bundled seed`)
  } catch (e) {
    console.error('[db] Bootstrap failed', e)
    throw e
  }
}

const globalForPrisma = globalThis as unknown as {
  __dbBootstrapped?: boolean
  prisma: PrismaClient | undefined
}

function ensureBootstrap() {
  if (!isServerless) return
  if (globalForPrisma.__dbBootstrapped) return
  bootstrapIfServerless()
  globalForPrisma.__dbBootstrapped = true
}

const baseClient = globalForPrisma.prisma ?? new PrismaClient({ log: ['error'] })
if (!isServerless && process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = baseClient
  globalForPrisma.__dbBootstrapped = true
}

// Intercept every query to ensure bootstrap has run first (serverless only).
export const db = baseClient.$extends({
  query: {
    $allOperations: async ({ args, query }) => {
      ensureBootstrap()
      return query(args)
    },
  },
}) as unknown as PrismaClient

export async function ensureDbReady() {
  ensureBootstrap()
  return db
}
