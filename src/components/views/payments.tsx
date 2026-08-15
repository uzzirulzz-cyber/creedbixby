'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { CreditCard, DollarSign, ExternalLink, Plus } from 'lucide-react'
import { useRouter } from '@/components/router'
import { useToast } from '@/hooks/use-toast'
import { formatCurrency, formatRelative } from '@/lib/crm'

interface Payment {
  id: string; amount: number; currency: string; status: string; provider: string;
  providerPaymentId: string | null; invoiceUrl: string | null; description: string | null;
  createdAt: string; lead?: { id: string; name: string } | null
}

const STATUS_COLOR: Record<string, string> = {
  pending: 'bg-amber-500', succeeded: 'bg-emerald-500', failed: 'bg-rose-500', refunded: 'bg-slate-500',
}

export function PaymentsView() {
  const [items, setItems] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ amount: '', currency: 'USD', description: '', leadId: '' })
  const [creatingInv, setCreatingInv] = useState(false)
  const { params } = useRouter()
  const { toast } = useToast()

  const refresh = async () => {
    setLoading(true)
    try { setItems(await api<Payment[]>('/api/payments')) }
    catch (e) { toast({ title: 'Failed', description: e.message, variant: 'destructive' }) }
    finally { setLoading(false) }
  }
  useEffect(() => {
    refresh()
    if (typeof params.amount === 'number') setForm((f) => ({ ...f, amount: String(params.amount) }))
    if (typeof params.currency === 'string') setForm((f) => ({ ...f, currency: params.currency as string }))
    if (typeof params.leadId === 'string') setForm((f) => ({ ...f, leadId: params.leadId as string }))
    if (typeof params.amount === 'number' || typeof params.leadId === 'string') setCreating(true)
  }, [params.amount, params.currency, params.leadId])

  const create = async () => {
    setCreatingInv(true)
    try {
      const p = await api<Payment>('/api/payments/checkout', {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(form.amount), currency: form.currency, description: form.description,
          leadId: form.leadId || null,
        }),
      })
      toast({ title: 'Checkout created', description: 'Opening invoice URL...' })
      if (p.invoiceUrl) window.open(p.invoiceUrl, '_blank')
      setCreating(false)
      refresh()
    } catch (e) {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' })
    } finally { setCreatingInv(false) }
  }

  const total = items.filter(p => p.status === 'succeeded').reduce((s, p) => s + p.amount, 0)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Payments</h1>
          <p className="text-sm text-muted-foreground">{items.length} transactions · {formatCurrency(total)} collected</p>
        </div>
        <Button size="sm" onClick={() => setCreating(true)} className="gap-1.5"><Plus className="h-4 w-4" /> Create invoice</Button>
      </div>

      {loading ? <Skeleton className="h-96" /> : (
        <Card className="p-0 divide-y">
          {items.map((p) => (
            <div key={p.id} className="p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="rounded-md bg-muted p-2"><CreditCard className="h-4 w-4" /></div>
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">{p.description ?? 'Invoice'}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {p.lead?.name ?? 'No lead'} · {formatRelative(p.createdAt)} · {p.provider}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="font-semibold">{formatCurrency(p.amount, p.currency)}</div>
                </div>
                <Badge className={`text-white ${STATUS_COLOR[p.status] ?? 'bg-muted'}`}>{p.status}</Badge>
                {p.invoiceUrl && (
                  <Button variant="ghost" size="icon" onClick={() => window.open(p.invoiceUrl!, '_blank')}>
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><DollarSign className="h-5 w-5" /> Create invoice</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>Amount *</Label>
              <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div>
              <Label>Currency</Label>
              <Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
            </div>
            <div>
              <Label>Description</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Q4 enterprise license" />
            </div>
            <div>
              <Label>Lead ID (optional)</Label>
              <Input value={form.leadId} onChange={(e) => setForm({ ...form, leadId: e.target.value })} placeholder="cuid..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
            <Button onClick={create} disabled={creatingInv || !form.amount}>
              {creatingInv ? 'Creating...' : 'Create & open checkout'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
