'use client'
import { useEffect, useState, useCallback } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Plus, Search, Sparkles, Mail, Building2, ChevronRight } from 'lucide-react'
import { LEAD_STAGES, LEAD_SOURCES, formatCurrency, formatRelative, initials, stageColor, stageLabel } from '@/lib/crm'
import { useRouter } from '@/components/router'
import type { Lead } from '@/lib/types'
import { useToast } from '@/hooks/use-toast'

export function LeadsView() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [stage, setStage] = useState<string>('all')
  const [source, setSource] = useState<string>('all')
  const [sort, setSort] = useState<string>('createdAt')
  const [creating, setCreating] = useState(false)
  const { params, navigate } = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    if (typeof params.q === 'string' && params.q) setQ(params.q)
  }, [params.q])

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const sp = new URLSearchParams()
      if (q) sp.set('q', q)
      if (stage !== 'all') sp.set('stage', stage)
      if (source !== 'all') sp.set('source', source)
      sp.set('sort', sort)
      const data = await api<Lead[]>(`/api/leads?${sp.toString()}`)
      setLeads(data)
    } catch (e) {
      toast({ title: 'Failed to load leads', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [q, stage, source, sort, toast])

  useEffect(() => {
    const t = setTimeout(refresh, 250)
    return () => clearTimeout(t)
  }, [refresh])

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Leads</h1>
          <p className="text-sm text-muted-foreground">{leads.length} of all stages</p>
        </div>
        <div className="flex gap-2">
          <Button variant="default" size="sm" onClick={() => navigate('lead-generator')} className="gap-1.5">
            <Sparkles className="h-4 w-4" /> Generate leads with AI
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCreating(true)} className="gap-1.5"><Plus className="h-4 w-4" /> New lead</Button>
        </div>
      </div>

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search by name, email, company..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-8 h-9" />
          </div>
          <Select value={stage} onValueChange={setStage}>
            <SelectTrigger className="w-[150px] h-9"><SelectValue placeholder="Stage" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stages</SelectItem>
              {LEAD_STAGES.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={source} onValueChange={setSource}>
            <SelectTrigger className="w-[150px] h-9"><SelectValue placeholder="Source" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sources</SelectItem>
              {LEAD_SOURCES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-[150px] h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="createdAt">Newest</SelectItem>
              <SelectItem value="value">Value (desc)</SelectItem>
              <SelectItem value="name">Name (A-Z)</SelectItem>
              <SelectItem value="expectedCloseDate">Close date</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {loading ? (
          <div className="p-4 space-y-2">
            {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        ) : leads.length === 0 ? (
          <div className="p-10 text-center text-muted-foreground">
            <p>No leads found. Try adjusting filters or create a new lead.</p>
          </div>
        ) : (
          <div className="divide-y">
            {leads.map((lead) => (
              <button
                key={lead.id}
                onClick={() => navigate('leads', { detailId: lead.id })}
                className="w-full flex items-center gap-4 p-3.5 hover:bg-muted/40 transition-colors text-left"
              >
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-muted text-xs">{initials(lead.name)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium truncate">{lead.name}</span>
                    <span className={`inline-flex h-1.5 w-1.5 rounded-full ${stageColor(lead.stage)}`} />
                    <span className="text-xs text-muted-foreground">{stageLabel(lead.stage)}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                    {lead.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {lead.email}</span>}
                    {lead.company && <span className="flex items-center gap-1"><Building2 className="h-3 w-3" /> {lead.company}</span>}
                  </div>
                </div>
                <div className="hidden sm:block text-right">
                  <div className="font-semibold">{formatCurrency(lead.value, lead.currency)}</div>
                  <div className="text-xs text-muted-foreground">{lead.probability}% · {formatRelative(lead.createdAt)}</div>
                </div>
                {lead.aiScore !== null && (
                  <div className="hidden md:flex flex-col items-center gap-0.5 px-2 py-1 rounded-md bg-muted/40">
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground"><Sparkles className="h-3 w-3" /> AI</div>
                    <div className={`text-sm font-bold ${lead.aiScore >= 70 ? 'text-emerald-500' : lead.aiScore >= 40 ? 'text-amber-500' : 'text-muted-foreground'}`}>{lead.aiScore}</div>
                  </div>
                )}
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        )}
      </Card>

      <CreateLeadDialog open={creating} onOpenChange={setCreating} onCreated={() => refresh()} />
    </div>
  )
}

export function CreateLeadDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (v: boolean) => void; onCreated: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', value: '', stage: 'new', source: 'website', notes: '' })
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  const submit = async () => {
    setSaving(true)
    try {
      await api('/api/leads', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          email: form.email || null,
          phone: form.phone || null,
          company: form.company || null,
          value: form.value ? Number(form.value) : 0,
          stage: form.stage,
          source: form.source,
          notes: form.notes || null,
        }),
      })
      toast({ title: 'Lead created', description: form.name })
      setForm({ name: '', email: '', phone: '', company: '', value: '', stage: 'new', source: 'website', notes: '' })
      onOpenChange(false)
      onCreated()
    } catch (e) {
      toast({ title: 'Failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New lead</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label htmlFor="name">Name *</Label>
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Acme Corp — Jane Doe" />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="company">Company</Label>
              <Input id="company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="value">Deal value</Label>
              <Input id="value" type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
            </div>
            <div>
              <Label>Stage</Label>
              <Select value={form.stage} onValueChange={(v) => setForm({ ...form, stage: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEAD_STAGES.filter((s) => s.id !== 'won' && s.id !== 'lost').map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Source</Label>
              <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEAD_SOURCES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={saving || !form.name.trim()}>{saving ? 'Saving...' : 'Create lead'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
