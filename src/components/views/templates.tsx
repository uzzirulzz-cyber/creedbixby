'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, FileText, Mail, MessageSquare, Phone } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { formatRelative } from '@/lib/crm'
import type { Template } from '@/lib/types'

const CATEGORY_ICONS: Record<string, typeof FileText> = {
  email: Mail, sms: MessageSquare, call_script: Phone, proposal: FileText,
}

export function TemplatesView() {
  const [items, setItems] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState<Template | null>(null)
  const { toast } = useToast()

  const refresh = async () => {
    setLoading(true)
    try {
      const data = await api<Template[]>(`/api/templates${filter !== 'all' ? `?category=${filter}` : ''}`)
      setItems(data); setSelected(null)
    } catch (e) {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' })
    } finally { setLoading(false) }
  }
  useEffect(() => { refresh() }, [filter])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Templates</h1>
          <p className="text-sm text-muted-foreground">Reusable email, SMS, and call scripts</p>
        </div>
        <Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" /> New template</Button>
      </div>

      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="email">Email</TabsTrigger>
          <TabsTrigger value="sms">SMS</TabsTrigger>
          <TabsTrigger value="call_script">Call scripts</TabsTrigger>
          <TabsTrigger value="proposal">Proposals</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-0 lg:col-span-1 divide-y max-h-[70vh] overflow-y-auto">
          {loading ? <Skeleton className="h-40" /> : items.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">No templates.</div>
          ) : items.map((t) => {
            const Icon = CATEGORY_ICONS[t.category] ?? FileText
            return (
              <button
                key={t.id}
                onClick={() => setSelected(t)}
                className={`w-full p-3 text-left hover:bg-muted/40 transition-colors ${selected?.id === t.id ? 'bg-muted/60' : ''}`}
              >
                <div className="flex items-start gap-2">
                  <Icon className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{t.name}</div>
                    {t.subject && <div className="text-xs text-muted-foreground truncate">{t.subject}</div>}
                    <div className="text-[10px] text-muted-foreground mt-0.5">{formatRelative(t.updatedAt)}</div>
                  </div>
                </div>
              </button>
            )
          })}
        </Card>

        <Card className="lg:col-span-2 p-6">
          {!selected ? (
            <div className="text-center text-muted-foreground py-12">Select a template to preview</div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">{selected.name}</h3>
                <Badge variant="secondary" className="capitalize">{selected.category.replace('_', ' ')}</Badge>
              </div>
              {selected.subject && (
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground">Subject</Label>
                  <div className="text-sm font-medium">{selected.subject}</div>
                </div>
              )}
              <div>
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">Body</Label>
                <pre className="text-sm whitespace-pre-wrap font-sans mt-1 p-3 rounded-md bg-muted/40">{selected.body}</pre>
              </div>
              {selected.variables.length > 0 && (
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground">Variables</Label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selected.variables.map((v) => <Badge key={v} variant="outline" className="font-mono text-xs">{`{{${v}}}`}</Badge>)}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
