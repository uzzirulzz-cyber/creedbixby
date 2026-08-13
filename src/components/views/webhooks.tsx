'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Webhook, Trash2, Zap } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { formatRelative } from '@/lib/crm'

interface WebhookRow {
  id: string; url: string; event: string; active: boolean;
  lastFiredAt: string | null; lastStatus: number | null; createdAt: string;
}

const EVENTS = ['lead.created', 'lead.updated', 'lead.deleted', 'deal.won', 'deal.lost', 'email.sent', 'payment.created', 'payment.succeeded']

export function WebhooksView() {
  const [items, setItems] = useState<WebhookRow[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ url: '', event: 'lead.created', secret: '' })
  const { toast } = useToast()

  const refresh = async () => {
    setLoading(true)
    try { setItems(await api<WebhookRow[]>('/api/webhooks')) }
    catch (e) { toast({ title: 'Failed', description: e.message, variant: 'destructive' }) }
    finally { setLoading(false) }
  }
  useEffect(() => { refresh() }, [])

  const create = async () => {
    try {
      await api('/api/webhooks', { method: 'POST', body: JSON.stringify(form) })
      toast({ title: 'Webhook added' })
      setForm({ url: '', event: 'lead.created', secret: '' })
      setCreating(false); refresh()
    } catch (e) { toast({ title: 'Failed', description: e.message, variant: 'destructive' }) }
  }

  const remove = async (id: string) => {
    try {
      await api(`/api/webhooks?id=${id}`, { method: 'DELETE' })
      toast({ title: 'Deleted' }); refresh()
    } catch (e) { toast({ title: 'Failed', description: e.message, variant: 'destructive' }) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Webhooks</h1>
          <p className="text-sm text-muted-foreground">{items.length} outbound endpoints · {items.filter(w => w.active).length} active</p>
        </div>
        <Button size="sm" onClick={() => setCreating(true)} className="gap-1.5"><Plus className="h-4 w-4" /> New webhook</Button>
      </div>

      {creating && (
        <Card className="p-4 space-y-3">
          <div>
            <Label>URL *</Label>
            <Input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://hooks.zapier.com/..." />
          </div>
          <div>
            <Label>Event</Label>
            <Select value={form.event} onValueChange={(v) => setForm({ ...form, event: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {EVENTS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Secret (optional)</Label>
            <Input value={form.secret} onChange={(e) => setForm({ ...form, secret: e.target.value })} placeholder="whsec_..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
            <Button onClick={create}>Add webhook</Button>
          </div>
        </Card>
      )}

      {loading ? <Skeleton className="h-96" /> : (
        <Card className="p-0 divide-y">
          {items.map((w) => (
            <div key={w.id} className="p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`rounded-md p-2 ${w.active ? 'bg-emerald-500/15 text-emerald-500' : 'bg-muted text-muted-foreground'}`}>
                  <Webhook className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">{w.url}</div>
                  <div className="text-xs text-muted-foreground flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-xs">{w.event}</Badge>
                    {w.lastFiredAt && <span>last fired {formatRelative(w.lastFiredAt)} · {w.lastStatus ?? '—'}</span>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={w.active ? 'default' : 'secondary'}>{w.active ? 'Active' : 'Paused'}</Badge>
                <Button variant="ghost" size="icon" onClick={() => remove(w.id)}><Trash2 className="h-4 w-4 text-rose-500" /></Button>
              </div>
            </div>
          ))}
          {items.length === 0 && (
            <div className="p-10 text-center text-muted-foreground">
              <Zap className="h-8 w-8 mx-auto mb-2 opacity-50" />
              No webhooks yet. Add one to forward events to Slack, Zapier, Make, or your own backend.
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
