'use client'
import { useState, useEffect } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Checkbox } from '@/components/ui/checkbox'
import { Slider } from '@/components/ui/slider'
import {
  Sparkles, Wand2, Users, Building2, Mail, Phone, MapPin, DollarSign,
  CheckCircle2, AlertCircle, Loader2, Zap, Target, ChevronRight, RotateCcw, Download
} from 'lucide-react'
import { useRouter } from '@/components/router'
import { useToast } from '@/hooks/use-toast'
import { formatCurrency, initials } from '@/lib/crm'

interface GeneratedLead {
  name: string
  email: string
  phone: string
  company: string
  companyName: string
  companyIndustry: string
  companySize: string
  companyRevenue: string
  companyWebsite: string
  companyCity: string
  companyCountry: string
  contactName: string
  contactTitle: string
  value: number
  currency: string
  stage: string
  source: string
  tags: string[]
  notes: string
  aiScore: number
  aiSummary: string
  painPoint: string
  rationale: string
}

interface GenResult {
  leads: GeneratedLead[]
  vertical: string
  dealSize: { min: number; max: number }
  count: number
  aiInsight: string
  icp: string
}

const PRESETS = [
  { label: 'SaaS — Mid-market CTOs', text: 'B2B SaaS companies with 50-200 employees, $1M-$10M ARR, looking to improve their sales pipeline. Decision-maker: CTO or VP Engineering. Deal size: $25k-$75k/year.' },
  { label: 'Fintech — Series A startups', text: 'Series A fintech startups in North America or Europe, focused on payments or lending. Team size 11-50. Looking for compliance and onboarding tools. Deal size: $15k-$50k.' },
  { label: 'E-commerce — D2C brands', text: 'Direct-to-consumer e-commerce brands doing $5M+ revenue, primarily Shopify or WooCommerce. Looking for retention and customer insight tools. Deal size: $2k-$15k/month.' },
  { label: 'Healthcare — Clinics & hospitals', text: 'Mid-sized healthcare providers (51-200 staff) in North America, EU, or Australia. Pain points: patient scheduling, data fragmentation, billing. Deal size: $30k-$150k.' },
  { label: 'Logistics — Freight forwarders', text: 'Freight forwarding and last-mile logistics companies, 50-500 employees, operating in Asia or Middle East. Looking for route optimization and visibility. Deal size: $40k-$120k.' },
  { label: 'Manufacturing — Mid-size factories', text: 'Mid-sized manufacturing companies (200-1000 employees) in Germany, India, or USA. Pain: downtime tracking, quality control, supply chain visibility. Deal size: $50k-$200k.' },
]

export function LeadGeneratorView() {
  const [icp, setIcp] = useState('')
  const [count, setCount] = useState(8)
  const [generating, setGenerating] = useState(false)
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<GenResult | null>(null)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const { toast } = useToast()
  const { navigate } = useRouter()

  const generate = async () => {
    if (icp.trim().length < 10) {
      toast({ title: 'ICP too short', description: 'Describe your ideal customer in at least 10 characters', variant: 'destructive' })
      return
    }
    setGenerating(true)
    setResult(null)
    setSelected(new Set())
    try {
      const res = await api<GenResult>('/api/leads/generate', {
        method: 'POST',
        body: JSON.stringify({ icp, count }),
      })
      setResult(res)
      // Pre-select all leads
      setSelected(new Set(res.leads.map((_, i) => i)))
      toast({ title: `${res.leads.length} leads generated`, description: `Vertical: ${res.vertical} · ${formatCurrency(res.dealSize.min)}-${formatCurrency(res.dealSize.max)} deal size` })
    } catch (e) {
      toast({ title: 'Generation failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setGenerating(false)
    }
  }

  const toggleSelect = (i: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })
  }

  const toggleAll = () => {
    if (!result) return
    if (selected.size === result.leads.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(result.leads.map((_, i) => i)))
    }
  }

  const importSelected = async () => {
    if (!result || selected.size === 0) return
    setImporting(true)
    try {
      const leadsToImport = result.leads.filter((_, i) => selected.has(i))
      const res = await api<{ inserted: number; skipped: number }>('/api/leads/generate/import', {
        method: 'POST',
        body: JSON.stringify({ leads: leadsToImport }),
      })
      toast({
        title: `${res.inserted} leads imported`,
        description: res.skipped > 0 ? `${res.skipped} skipped (duplicates)` : 'All imported successfully',
      })
      // Remove imported leads from the list
      const remaining = result.leads.filter((_, i) => !selected.has(i))
      setResult({ ...result, leads: remaining, count: remaining.length })
      setSelected(new Set())
    } catch (e) {
      toast({ title: 'Import failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="rounded-xl border bg-gradient-to-br from-card via-card to-primary/5 p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 h-32 w-32 bg-primary/10 blur-3xl rounded-full -translate-y-1/3 translate-x-1/3" />
        <div className="relative">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-primary mb-2">
            <Wand2 className="h-3 w-3" /> Free · No signup · No credit card
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">AI Lead Generator</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Describe your ideal customer in plain English. We'll instantly generate realistic prospects with company intel, decision-maker contacts, pain points, and AI scores — ready to import into your pipeline.
          </p>
        </div>
      </div>

      {/* ICP input */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" />
          <h2 className="font-semibold">Describe your ideal customer profile (ICP)</h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <span className="text-xs text-muted-foreground self-center mr-1">Quick presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => setIcp(p.text)}
              className="text-xs px-2.5 py-1 rounded-full border hover:bg-muted/60 transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div>
          <Label htmlFor="icp">ICP description</Label>
          <Textarea
            id="icp"
            value={icp}
            onChange={(e) => setIcp(e.target.value)}
            rows={4}
            placeholder="e.g. B2B SaaS companies with 50-200 employees, $1M-$10M ARR, in North America. Decision-maker: VP Sales or CRO. Pain points: low trial-to-paid conversion, manual pipeline tracking. Deal size: $25k-$75k/year."
            className="resize-none"
          />
          <div className="flex justify-between items-center mt-1 text-xs text-muted-foreground">
            <span>{icp.length} characters</span>
            <span>Detects: vertical · deal size · region</span>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 items-end">
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-2">
              <Label>Number of leads</Label>
              <span className="text-sm font-medium">{count}</span>
            </div>
            <Slider value={[count]} onValueChange={(v) => setCount(v[0])} min={3} max={20} step={1} />
            <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
              <span>3</span><span>10</span><span>20</span>
            </div>
          </div>
          <Button onClick={generate} disabled={generating} size="lg" className="gap-2">
            {generating ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating...</> : <><Sparkles className="h-4 w-4" /> Generate leads</>}
          </Button>
        </div>
      </Card>

      {/* AI insight */}
      {result?.aiInsight && (
        <Card className="p-5 border-primary/30 bg-primary/5">
          <div className="flex items-center gap-2 mb-2 text-primary">
            <Sparkles className="h-4 w-4" />
            <span className="text-xs uppercase tracking-wider font-medium">AI insight on your ICP</span>
          </div>
          <pre className="text-xs whitespace-pre-wrap font-mono bg-background/60 p-3 rounded-md max-h-48 overflow-y-auto">{result.aiInsight}</pre>
          <div className="flex items-center gap-3 mt-3 text-xs">
            <Badge variant="outline" className="capitalize">{result.vertical}</Badge>
            <Badge variant="outline">{formatCurrency(result.dealSize.min)} – {formatCurrency(result.dealSize.max)} deal size</Badge>
            <Badge variant="outline">{result.count} leads</Badge>
          </div>
        </Card>
      )}

      {/* Loading skeleton */}
      {generating && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="p-4 space-y-3">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-16 w-full" />
              <div className="flex gap-2">
                <Skeleton className="h-6 w-16" />
                <Skeleton className="h-6 w-20" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Generated leads */}
      {result && !generating && (
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <h2 className="font-semibold flex items-center gap-2">
                <Users className="h-4 w-4" /> {result.leads.length} leads generated
              </h2>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox checked={selected.size === result.leads.length && result.leads.length > 0} onCheckedChange={toggleAll} />
                <span className="text-muted-foreground">Select all ({selected.size} selected)</span>
              </label>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={generate} disabled={generating} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" /> Regenerate
              </Button>
              <Button
                size="sm"
                onClick={importSelected}
                disabled={importing || selected.size === 0}
                className="gap-1.5"
              >
                {importing ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Importing...</> : <><Download className="h-3.5 w-3.5" /> Import {selected.size} to CRM</>}
              </Button>
            </div>
          </div>

          {result.leads.length === 0 ? (
            <Card className="p-10 text-center">
              <CheckCircle2 className="h-10 w-10 mx-auto mb-3 text-emerald-500" />
              <div className="font-medium">All generated leads have been imported!</div>
              <Button variant="outline" size="sm" onClick={() => navigate('leads')} className="mt-3 gap-1.5">
                View imported leads <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {result.leads.map((lead, i) => {
                const isSelected = selected.has(i)
                return (
                  <Card
                    key={i}
                    className={`p-4 cursor-pointer transition-all ${isSelected ? 'border-primary ring-1 ring-primary/30 bg-primary/5' : 'hover:border-muted-foreground/30'}`}
                    onClick={() => toggleSelect(i)}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox checked={isSelected} className="mt-1" />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{lead.contactName}</div>
                        <div className="text-xs text-muted-foreground truncate">{lead.contactTitle}</div>
                      </div>
                      <div className={`text-xs font-bold px-2 py-1 rounded-md ${lead.aiScore >= 75 ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : lead.aiScore >= 60 ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400' : 'bg-muted text-muted-foreground'}`}>
                        <div className="flex items-center gap-0.5"><Sparkles className="h-2.5 w-2.5" /> {lead.aiScore}</div>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs">
                      <div className="flex items-center gap-1.5"><Building2 className="h-3 w-3 text-muted-foreground" /> <span className="truncate">{lead.companyName}</span></div>
                      <div className="flex items-center gap-1.5"><Mail className="h-3 w-3 text-muted-foreground" /> <span className="truncate">{lead.email}</span></div>
                      <div className="flex items-center gap-1.5"><MapPin className="h-3 w-3 text-muted-foreground" /> <span>{lead.companyCity}, {lead.companyCountry}</span></div>
                      <div className="flex items-center gap-1.5"><DollarSign className="h-3 w-3 text-muted-foreground" /> <span className="font-medium text-emerald-600 dark:text-emerald-400">{formatCurrency(lead.value, lead.currency)}</span></div>
                    </div>

                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                      <Badge variant="secondary" className="text-[10px]">{lead.companyIndustry}</Badge>
                      <Badge variant="outline" className="text-[10px]">{lead.companySize}</Badge>
                      <Badge variant="outline" className="text-[10px] capitalize">{lead.source}</Badge>
                    </div>

                    <div className="mt-3 pt-3 border-t text-xs text-muted-foreground">
                      <div className="flex items-start gap-1.5">
                        <AlertCircle className="h-3 w-3 mt-0.5 shrink-0" />
                        <span className="line-clamp-2">Pain: {lead.painPoint}</span>
                      </div>
                    </div>

                    {isSelected && (
                      <div className="mt-2 text-[10px] text-primary flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Selected for import
                      </div>
                    )}
                  </Card>
                )
              })}
            </div>
          )}

          {/* Import CTA at bottom too */}
          {result.leads.length > 0 && selected.size > 0 && (
            <Card className="p-4 flex items-center justify-between bg-primary/5 border-primary/30 sticky bottom-4">
              <div className="flex items-center gap-2 text-sm">
                <Zap className="h-4 w-4 text-primary" />
                <span><strong>{selected.size}</strong> leads ready to import</span>
              </div>
              <Button onClick={importSelected} disabled={importing} className="gap-1.5">
                {importing ? <><Loader2 className="h-4 w-4 animate-spin" /> Importing...</> : <><Download className="h-4 w-4" /> Import now</>}
              </Button>
            </Card>
          )}
        </div>
      )}

      {/* Empty state */}
      {!result && !generating && (
        <Card className="p-10 text-center text-muted-foreground">
          <Wand2 className="h-10 w-10 mx-auto mb-3 opacity-50" />
          <div className="font-medium text-foreground mb-1">No leads yet</div>
          <div className="text-sm">Describe your ICP above and click "Generate leads" to get started.</div>
          <div className="text-xs mt-3 flex items-center justify-center gap-4">
            <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-emerald-500" /> No payment</span>
            <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-emerald-500" /> No signup</span>
            <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-emerald-500" /> No API limits</span>
          </div>
        </Card>
      )}
    </div>
  )
}
