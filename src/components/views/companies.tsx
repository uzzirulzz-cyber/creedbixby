'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, Search, Globe, MapPin, Users } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface CompanyRow {
  id: string; name: string; website: string | null; industry: string | null; size: string | null;
  city: string | null; country: string | null; revenue: string | null;
  createdAt: string; _count: { contacts: number; leads: number };
}

export function CompaniesView() {
  const [companies, setCompanies] = useState<CompanyRow[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const { toast } = useToast()

  const refresh = async () => {
    setLoading(true)
    try {
      const data = await api<CompanyRow[]>(`/api/companies${q ? `?q=${encodeURIComponent(q)}` : ''}`)
      setCompanies(data)
    } catch (e) {
      toast({ title: 'Failed to load', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally { setLoading(false) }
  }

  useEffect(() => { const t = setTimeout(refresh, 200); return () => clearTimeout(t) }, [q])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Companies</h1>
          <p className="text-sm text-muted-foreground">{companies.length} accounts</p>
        </div>
        <Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" /> New company</Button>
      </div>

      <Card className="p-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name, industry, city..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-8 h-9" />
        </div>
      </Card>

      {loading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="divide-y">
            {companies.map((c) => (
              <div key={c.id} className="p-4 hover:bg-muted/40 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold">{c.name}</span>
                      {c.industry && <Badge variant="secondary" className="text-xs">{c.industry}</Badge>}
                      {c.size && <Badge variant="outline" className="text-xs">{c.size}</Badge>}
                      {c.revenue && <Badge variant="outline" className="text-xs">{c.revenue}</Badge>}
                    </div>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground flex-wrap">
                      {c.website && <a href={`https://${c.website}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-foreground"><Globe className="h-3 w-3" /> {c.website}</a>}
                      {(c.city || c.country) && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {[c.city, c.country].filter(Boolean).join(', ')}</span>}
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {c._count.contacts} contacts · {c._count.leads} leads</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
