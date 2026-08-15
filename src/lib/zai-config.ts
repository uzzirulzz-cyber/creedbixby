// Bundled Z.AI SDK config — read at build time from /etc/.z-ai-config
// On Vercel, the SDK can't find this file (different filesystem layout),
// so we write it to os.homedir() on first cold start.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

// Read the config at build/bundle time so it's embedded in the JS
let _configStr: string | null = null
try {
  _configStr = fs.readFileSync(path.join(process.cwd(), '.z-ai-config'), 'utf-8')
} catch {
  try {
    _configStr = fs.readFileSync('/etc/.z-ai-config', 'utf-8')
  } catch {
    _configStr = null
  }
}

export const ZAI_CONFIG_STRING = _configStr

export function ensureZaiConfig(): boolean {
  if (!ZAI_CONFIG_STRING) return false
  // Try writing to home dir (writable on Vercel)
  const homePath = path.join(os.homedir(), '.z-ai-config')
  try {
    if (!fs.existsSync(homePath)) {
      fs.writeFileSync(homePath, ZAI_CONFIG_STRING, { mode: 0o600 })
      console.log(`[zai] Wrote config to ${homePath}`)
    }
    return true
  } catch (e) {
    console.warn(`[zai] Failed to write config to ${homePath}:`, e)
    return false
  }
}
