'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Send, Mail, Plus } from 'lucide-react'
import { useRouter } from '@/components/router'
import { useToast } from '@/hooks/use-toast'
import { formatRelative } from '@/lib/crm'

interface EmailRow {
  id: string; to: string; subject: string; body: string; status: string;
  createdAt: string; sentAt: string | null; openedAt: string | null;
  contact?: { firstName: string; lastName: string } | null
}

const STATUS_COLOR: Record<string, string> = {
  sent: 'bg-sky-500', delivered: 'bg-sky-600', opened: 'bg-emerald-500', clicked: 'bg-emerald-600', bounced: 'bg-rose-500', queued: 'bg-amber-500', failed: 'bg-rose-600',
}

export function EmailsView() {
  const [items, setItems] = useState<EmailRow[]>([])
  const [loading, setLoading] = useState(true)
  const [composing, setComposing] = useState(false)
  const [form, setForm] = useState({ to: '', subject: '', body: '' })
  const [sending, setSending] = useState(false)
  const { params } = useRouter()
  const { toast } = useToast()

  const refresh = async () => {
    setLoading(true)
    try {
      const data = await api<EmailRow[]>('/api/emails?limit=50')
      setItems(data)
    } catch (e) {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' })
    } finally { setLoading(false) }
  }
  useEffect(() => {
    refresh()
    if (typeof params.to === 'string') {
      setForm((f) => ({ ...f, to: params.to as string }))
      setComposing(true)
    }
  }, [params.to])

  const send = async () => {
    if (!form.to || !form.subject || !form.body) {
      toast({ title: 'All fields required', variant: 'destructive' }); return
    }
    setSending(true)
    try {
      await api('/api/emails/send', { method: 'POST', body: JSON.stringify({ ...form, contactId: typeof params.contactId === 'string' ? params.contactId : undefined }) })
      toast({ title: 'Email sent', description: `To ${form.to}` })
      setForm({ to: '', subject: '', body: '' })
      setComposing(false)
      refresh()
    } catch (e) {
      toast({ title: 'Send failed', description: e.message, variant: 'destructive' })
    } finally { setSending(false) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Emails</h1>
          <p className="text-sm text-muted-foreground">{items.length} sent · {items.filter(e => e.status === 'opened').length} opened</p>
        </div>
        <Button size="sm" onClick={() => setComposing(true)} className="gap-1.5"><Plus className="h-4 w-4" /> Compose</Button>
      </div>

      {composing && (
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2"><Mail className="h-4 w-4" /> New email</h3>
            <Button variant="ghost" size="sm" onClick={() => setComposing(false)}>Cancel</Button>
          </div>
          <div>
            <Label>To</Label>
            <Input type="email" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} placeholder="recipient@example.com" />
          </div>
          <div>
            <Label>Subject</Label>
            <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div>
            <Label>Body</Label>
            <Textarea rows={6} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => toast({ title: 'Saved as draft' })}>Save draft</Button>
            <Button onClick={send} disabled={sending} className="gap-1.5"><Send className="h-4 w-4" /> {sending ? 'Sending...' : 'Send'}</Button>
          </div>
        </Card>
      )}

      {loading ? <Skeleton className="h-96" /> : (
        <Card className="p-0 divide-y">
          {items.map((e) => (
            <div key={e.id} className="p-3 hover:bg-muted/40 transition-colors">
              <div className="flex items-center justify-between gap-3 mb-1">
                <div className="font-medium text-sm truncate">{e.subject}</div>
                <Badge className={`text-white text-xs ${STATUS_COLOR[e.status] ?? 'bg-muted'}`}>{e.status}</Badge>
              </div>
              <div className="text-xs text-muted-foreground flex items-center gap-2">
                <span>To: {e.to}</span>
                <span>·</span>
                <span>{formatRelative(e.sentAt ?? e.createdAt)}</span>
                {e.openedAt && <><span>·</span><span className="text-emerald-500">opened {formatRelative(e.openedAt)}</span></>}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}
