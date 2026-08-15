// Convert the seed SQLite DB to a base64 TS module so it gets bundled
// into the serverless function. At runtime we decode + write to /tmp.
import fs from 'node:fs'
import path from 'node:path'

const seedPath = path.join(process.cwd(), 'db', 'seed.db')
const outPath = path.join(process.cwd(), 'src', 'lib', 'seed-db.ts')

const buf = fs.readFileSync(seedPath)
const b64 = buf.toString('base64')

// Split into chunks to avoid super-long lines
const chunks = b64.match(/.{1,80}/g) ?? [b64]
const ts = `// AUTO-GENERATED — base64-encoded seed.db for serverless bootstrap.
// Do not edit; run scripts/build-seed-db.ts to regenerate.
export const SEED_DB_BASE64 = ${JSON.stringify(chunks.join(''))}
export const SEED_DB_SIZE = ${buf.length}
`

fs.writeFileSync(outPath, ts)
console.log(`Wrote ${outPath} (${(ts.length/1024).toFixed(1)}KB, encodes ${(buf.length/1024).toFixed(1)}KB of seed.db)`)
