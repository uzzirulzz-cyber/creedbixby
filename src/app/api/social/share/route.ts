import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

// POST /api/social/share { platform, text, url? }
// Posts directly to Mastodon or Bluesky if configured. Other platforms return a share URL.
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<{ platform?: string; text?: string; url?: string; leadId?: string }>(req)
  const platform = String(body.platform ?? '').toLowerCase()
  const text = String(body.text ?? '').trim()
  const url = body.url ? String(body.url) : undefined
  if (!platform || !text) return err('platform and text are required', 422)
  const userId = await getCurrentUserId()

  if (platform === 'mastodon') {
    const integration = await db.integration.findUnique({ where: { provider: 'mastodon' } })
    if (!integration || integration.status !== 'connected') {
      return err('Mastodon not configured. Connect it in Integrations first, or use the share URL.', 400)
    }
    const cfg = JSON.parse(integration.config || '{}') as { instance?: string; accessToken?: string }
    if (!cfg.instance || !cfg.accessToken) return err('Mastodon instance URL and access token required', 400)
    try {
      const res = await fetch(`${cfg.instance.replace(/\/$/, '')}/api/v1/statuses`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${cfg.accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: `${text}${url ? `\n\n${url}` : ''}`, visibility: 'public' }),
      })
      const data = await res.json() as { id?: string; url?: string; error?: string }
      if (!res.ok) return err(`Mastodon post failed: ${data.error ?? res.statusText}`, 400)
      await audit({ userId, action: 'create', entity: 'social_post', entityId: data.id, after: { platform, text: text.slice(0, 80), url: data.url } })
      return ok({ platform, postId: data.id, postUrl: data.url, posted: true })
    } catch (e) {
      return err(`Mastodon error: ${e instanceof Error ? e.message : 'unknown'}`, 500)
    }
  }

  if (platform === 'bluesky') {
    const integration = await db.integration.findUnique({ where: { provider: 'bluesky' } })
    if (!integration || integration.status !== 'connected') {
      return err('Bluesky not configured. Connect it in Integrations first, or use the share URL.', 400)
    }
    const cfg = JSON.parse(integration.config || '{}') as { identifier?: string; password?: string }
    if (!cfg.identifier || !cfg.password) return err('Bluesky handle and app password required', 400)
    try {
      // 1. Create session
      const sessRes = await fetch('https://bsky.social/xrpc/com.atproto.server.createSession', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cfg.identifier, password: cfg.password }),
      })
      const sess = await sessRes.json() as { accessJwt?: string; did?: string; error?: string; message?: string }
      if (!sessRes.ok || !sess.accessJwt) {
        return err(`Bluesky auth failed: ${sess.message ?? sess.error ?? 'unknown'}`, 400)
      }
      // 2. Post
      const fullText = `${text}${url ? `\n\n${url}` : ''}`.slice(0, 300)
      const postRes = await fetch('https://bsky.social/xrpc/com.atproto.repo.createRecord', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${sess.accessJwt}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repo: sess.did,
          collection: 'app.bsky.feed.post',
          record: {
            $type: 'app.bsky.feed.post',
            text: fullText,
            createdAt: new Date().toISOString(),
            ...(url ? { embed: { $type: 'app.bsky.embed.external', external: { uri: url, title: text.slice(0, 60), description: '' } } } : {}),
          },
        }),
      })
      const post = await postRes.json() as { uri?: string; cid?: string; error?: string; message?: string }
      if (!postRes.ok) return err(`Bluesky post failed: ${post.message ?? post.error ?? 'unknown'}`, 400)
      await audit({ userId, action: 'create', entity: 'social_post', entityId: post.cid, after: { platform, text: text.slice(0, 80), uri: post.uri } })
      return ok({ platform, postId: post.cid, postUrl: post.uri, posted: true })
    } catch (e) {
      return err(`Bluesky error: ${e instanceof Error ? e.message : 'unknown'}`, 500)
    }
  }

  return err(`Direct posting not supported for ${platform}. Use the share URL instead.`, 400)
})
