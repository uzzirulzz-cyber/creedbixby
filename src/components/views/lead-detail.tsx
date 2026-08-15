'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ArrowLeft, Sparkles, Mail, Phone, Building2, Calendar, DollarSign, Trophy, Clock, CheckCircle2, XCircle, Share2 } from 'lucide-react'
import { LEAD_STAGES, LEAD_SOURCES, CURRENCIES, formatCurrency, formatRelative, initials, stageColor, stageLabel } from '@/lib/crm'
import { useRouter } from '@/components/router'
import { useToast } from '@/hooks/use-toast'
import { Skeleton } from '@/components/ui/skeleton'
import { ShareModal } from '@/components/common/share-modal'
import type { Lead } from '@/lib/types'

interface LeadDetail extends Lead {
  followUps: Array<{ id: string; title: string; type: string; status: string; dueAt: string; completedAt: string | null; owner?: { name: string | null } | null }>
  payments: Array<{ id: string; amount: number; currency: string; status: string; createdAt: string }>
  tasks: Array<{ id: string; title: string; status: string; priority: string }>
}

export function LeadDetailView({ leadId }: { leadId: string }) {
  const [lead, setLead] = useState<LeadDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [scoring, setScoring] = useState(false)
  const [summarizing, setSummarizing] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const { navigate } = useRouter()
  const { toast } = useToast()

  const refresh = async () => {
    setLoading(true)
    try {
      const data = await api<LeadDetail>(`/api/leads/${leadId}`)
      setLead(data)
    } catch (e) {
      toast({ title: 'Failed to load lead', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [leadId])

  const update = async (patch: Record<string, unknown>) => {
    try {
      const updated = await api<Lead>(`/api/leads/${leadId}`, { method: 'PATCH', body: JSON.stringify(patch) })
      setLead((l) => l ? { ...l, ...updated } as LeadDetail : l)
      toast({ title: 'Updated' })
    } catch (e) {
      toast({ title: 'Failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    }
  }

  const aiScore = async () => {
    setScoring(true)
    try {
      const res = await api<{ score: number; reasoning: string }>('/api/ai/lead-score', { method: 'POST', body: JSON.stringify({ leadId }) })
      setLead((l) => l ? { ...l, aiScore: res.score, aiSummary: res.reasoning } as LeadDetail : l)
      toast({ title: `AI score: ${res.score}/100`, description: res.reasoning })
    } catch (e) {
      toast({ title: 'AI scoring failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setScoring(false)
    }
  }

  const aiSummary = async () => {
    setSummarizing(true)
    try {
      const res = await api<{ summary: string }>('/api/ai/summarize', { method: 'POST', body: JSON.stringify({ leadId }) })
      setLead((l) => l ? { ...l, aiSummary: res.summary } as LeadDetail : l)
      toast({ title: 'AI summary ready' })
    } catch (e) {
      toast({ title: 'AI summarize failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setSummarizing(false)
    }
  }

  if (loading) return <Skeleton className="h-96 w-full rounded-xl" />
  if (!lead) return <div className="p-6 text-destructive">Lead not found.</div>

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={() => navigate('leads')} className="gap-1.5">
        <ArrowLeft className="h-4 w-4" /> Back to leads
      </Button>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Left col — main */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex gap-3 items-start">
                <Avatar className="h-12 w-12"><AvatarFallback className="bg-primary/15 text-primary">{initials(lead.name)}</AvatarFallback></Avatar>
                <div>
                  <h1 className="text-xl font-bold">{lead.name}</h1>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                    {lead.email && <a href={`mailto:${lead.email}`} className="flex items-center gap-1 hover:text-foreground"><Mail className="h-3 w-3" /> {lead.email}</a>}
                    {lead.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {lead.phone}</span>}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={aiScore} disabled={scoring} className="gap-1.5">
                  <Sparkles className="h-4 w-4" /> {scoring ? 'Scoring...' : 'AI score'}
                </Button>
                <Button variant="outline" size="sm" onClick={aiSummary} disabled={summarizing} className="gap-1.5">
                  <Sparkles className="h-4 w-4" /> {summarizing ? 'Summarizing...' : 'AI summary'}
                </Button>
                <Button variant="outline" size="sm" onClick={() => setShareOpen(true)} className="gap-1.5">
                  <Share2 className="h-4 w-4" /> Share
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
              <Stat label="Stage">
                <Select value={lead.stage} onValueChange={(v) => update({ stage: v })}>
                  <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {LEAD_STAGES.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Stat>
              <Stat label="Value">
                <Input type="number" value={lead.value} onChange={(e) => update({ value: Number(e.target.value) })} className="h-8" />
              </Stat>
              <Stat label="Currency">
                <Select value={lead.currency} onValueChange={(v) => update({ currency: v })}>
                  <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Stat>
              <Stat label="Probability">
                <div className="text-2xl font-bold">{lead.probability}%</div>
              </Stat>
            </div>

            {lead.aiScore !== null && (
              <div className="mt-5 rounded-lg border border-primary/30 bg-primary/5 p-3">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-primary"><Sparkles className="h-3 w-3" /> AI Lead Score</div>
                  <span className={`text-2xl font-bold ${lead.aiScore >= 70 ? 'text-emerald-500' : lead.aiScore >= 40 ? 'text-amber-500' : 'text-rose-500'}`}>{lead.aiScore}</span>
                </div>
                {lead.aiSummary && <p className="text-sm text-muted-foreground whitespace-pre-wrap">{lead.aiSummary}</p>}
              </div>
            )}
          </Card>

          <Tabs defaultValue="activity">
            <TabsList>
              <TabsTrigger value="activity">Activity</TabsTrigger>
              <TabsTrigger value="followups">Follow-ups ({lead.followUps.length})</TabsTrigger>
              <TabsTrigger value="tasks">Tasks ({lead.tasks.length})</TabsTrigger>
              <TabsTrigger value="payments">Payments ({lead.payments.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="activity" className="mt-3">
              <Card className="p-4">
                <Label className="mb-2 block">Notes</Label>
                <Textarea
                  defaultValue={lead.notes ?? ''}
                  placeholder="Add notes about this lead..."
                  rows={4}
                  onBlur={(e) => { if (e.target.value !== (lead.notes ?? '')) update({ notes: e.target.value }) }}
                />
              </Card>
            </TabsContent>
            <TabsContent value="followups" className="mt-3">
              <Card className="p-0 divide-y">
                {lead.followUps.length === 0 && <div className="p-4 text-sm text-muted-foreground">No follow-ups yet.</div>}
                {lead.followUps.map((f) => (
                  <div key={f.id} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium flex items-center gap-2">
                        {f.status === 'done' ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Clock className="h-3.5 w-3.5 text-amber-500" />}
                        {f.title}
                      </div>
                      <div className="text-xs text-muted-foreground capitalize">{f.type} · due {formatRelative(f.dueAt)}</div>
                    </div>
                    <Badge variant={f.status === 'done' ? 'default' : 'secondary'} className="capitalize">{f.status}</Badge>
                  </div>
                ))}
              </Card>
            </TabsContent>
            <TabsContent value="tasks" className="mt-3">
              <Card className="p-0 divide-y">
                {lead.tasks.length === 0 && <div className="p-4 text-sm text-muted-foreground">No tasks.</div>}
                {lead.tasks.map((t) => (
                  <div key={t.id} className="p-3 flex items-center justify-between">
                    <span className="text-sm font-medium">{t.title}</span>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="capitalize">{t.priority}</Badge>
                      <Badge variant="secondary" className="capitalize">{t.status.replace('_', ' ')}</Badge>
                    </div>
                  </div>
                ))}
              </Card>
            </TabsContent>
            <TabsContent value="payments" className="mt-3">
              <Card className="p-0 divide-y">
                {lead.payments.length === 0 && <div className="p-4 text-sm text-muted-foreground">No payments recorded.</div>}
                {lead.payments.map((p) => (
                  <div key={p.id} className="p-3 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold">{formatCurrency(p.amount, p.currency)}</div>
                      <div className="text-xs text-muted-foreground">{formatRelative(p.createdAt)}</div>
                    </div>
                    <Badge variant={p.status === 'succeeded' ? 'default' : 'secondary'} className="capitalize">{p.status}</Badge>
                  </div>
                ))}
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right col — meta */}
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="font-semibold mb-3">Details</h3>
            <div className="space-y-3 text-sm">
              <Row label="Owner" value={lead.owner?.name ?? '—'} />
              <Row label="Assignee" value={lead.assignee?.name ?? '—'} />
              <Row label="Company" value={lead.companyRel?.name ?? lead.company ?? '—'} />
              <Row label="Contact" value={lead.contact ? `${lead.contact.firstName} ${lead.contact.lastName}` : '—'} />
              <Row label="Source" value={<span className="capitalize">{lead.source ?? '—'}</span>} />
              <Row label="Created" value={formatRelative(lead.createdAt)} />
              <Row label="Expected close" value={lead.expectedCloseDate ? formatRelative(lead.expectedCloseDate) : '—'} />
            </div>
            {lead.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1">
                {lead.tags.map((t) => <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>)}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="font-semibold mb-3">Quick actions</h3>
            <div className="space-y-2">
              <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => navigate('ai', { context: `lead:${lead.id}` })}>
                <Sparkles className="h-4 w-4" /> Ask AI about this lead
              </Button>
              <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => navigate('emails', { to: lead.email, leadId: lead.id })}>
                <Mail className="h-4 w-4" /> Send email
              </Button>
              <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => navigate('payments', { leadId: lead.id, amount: lead.value, currency: lead.currency })}>
                <DollarSign className="h-4 w-4" /> Create invoice
              </Button>
              <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => navigate('calendar', { leadId: lead.id })}>
                <Calendar className="h-4 w-4" /> Schedule meeting
              </Button>
              <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => setShareOpen(true)}>
                <Share2 className="h-4 w-4" /> Share to social
              </Button>
              {lead.stage !== 'won' && lead.stage !== 'lost' && (
                <>
                  <Button variant="outline" size="sm" className="w-full justify-start text-emerald-600" onClick={() => update({ stage: 'won' })}>
                    <Trophy className="h-4 w-4" /> Mark as won
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-start text-rose-600" onClick={() => update({ stage: 'lost' })}>
                    <XCircle className="h-4 w-4" /> Mark as lost
                  </Button>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>

      <ShareModal
        open={shareOpen}
        onOpenChange={setShareOpen}
        leadId={lead.id}
        title={`Share lead: ${lead.name}`}
        initialText={`Just closed a deal with ${lead.company ?? 'a great client'}! ${formatCurrency(lead.value, lead.currency)} ${lead.currency} ${lead.stage === 'won' ? '🏆' : '🚀'}\n\n#sales #CRM #creed`}
        url={typeof window !== 'undefined' ? `${window.location.origin}/?lead=${lead.id}` : undefined}
      />
    </div>
  )
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">{label}</div>
      {children}
    </div>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  )
}
