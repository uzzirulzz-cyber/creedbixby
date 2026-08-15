'use client'
import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Loader2, ExternalLink, Send, Globe, Cloud, Twitter, Linkedin, Facebook, MessageCircle, Hash, Mail, Sparkles } from 'lucide-react'
import { SOCIAL_PLATFORMS } from '@/lib/crm'
import { api } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'

const ICONS: Record<string, typeof Send> = {
  twitter: Twitter, linkedin: Linkedin, facebook: Facebook, whatsapp: MessageCircle,
  telegram: Send, reddit: Hash, mastodon: Globe, bluesky: Cloud, email: Mail,
}

interface ShareModalProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  initialText?: string
  title?: string
  url?: string
  leadId?: string
}

export function ShareModal({ open, onOpenChange, initialText = '', title = 'Share to social media', url, leadId }: ShareModalProps) {
  const [text, setText] = useState(initialText)
  const [posting, setPosting] = useState<string | null>(null)
  const { toast } = useToast()

  const handleShare = async (platformId: string, shareUrlFn: (text: string, url?: string) => string, directPostable?: boolean) => {
    if (directPostable) {
      // Try to post directly via API
      setPosting(platformId)
      try {
        const res = await api<{ posted: boolean; postUrl?: string }>('/api/social/share', {
          method: 'POST',
          body: JSON.stringify({ platform: platformId, text, url, leadId }),
        })
        toast({ title: `Posted to ${platformId}`, description: res.postUrl ?? 'Success' })
      } catch (e) {
        // Fall back to share URL
        toast({ title: `${platformId} not configured`, description: 'Opening share URL instead. Configure in Integrations for direct posting.' })
        window.open(shareUrlFn(text, url), '_blank', 'noopener,noreferrer')
      } finally {
        setPosting(null)
      }
    } else {
      // Just open the share URL
      window.open(shareUrlFn(text, url), '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> {title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div>
            <Label>Message</Label>
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              placeholder="Write your post..."
              maxLength={500}
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>{text.length}/500</span>
              {url && <span className="truncate max-w-[200px]">📎 {url}</span>}
            </div>
          </div>

          <div>
            <Label className="mb-2 block">Choose platform</Label>
            <div className="grid grid-cols-3 gap-2">
              {SOCIAL_PLATFORMS.map((p) => {
                const Icon = ICONS[p.id] ?? Send
                const directPostable = p.id === 'mastodon' || p.id === 'bluesky'
                const isPosting = posting === p.id
                return (
                  <button
                    key={p.id}
                    onClick={() => handleShare(p.id, p.shareUrl, directPostable)}
                    disabled={isPosting || !text.trim()}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border hover:bg-muted/40 transition-colors disabled:opacity-50 ${p.color}`}
                  >
                    {isPosting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
                    <span className="text-[11px] font-medium">{p.label}</span>
                    {directPostable && <Badge variant="outline" className="text-[8px] px-1 py-0 h-3 bg-white/20 border-white/30 text-white">Direct</Badge>}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="rounded-md bg-muted/40 p-2 text-[11px] text-muted-foreground">
            <strong>Direct posting</strong> (no popup): Mastodon, Bluesky — requires setup in Integrations.
            <br />
            <strong>Share URL</strong> (opens new tab): Twitter/X, LinkedIn, Facebook, WhatsApp, Telegram, Reddit, Email — no setup needed, 100% free.
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
