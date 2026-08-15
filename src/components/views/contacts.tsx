'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { Mail, Phone, Plus, Search, Building2 } from 'lucide-react'
import { useRouter } from '@/components/router'
import { useToast } from '@/hooks/use-toast'
import { formatRelative, initials } from '@/lib/crm'
import type { Contact } from '@/lib/types'

export function ContactsView() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const { navigate } = useRouter()
  const { toast } = useToast()

  const refresh = async () => {
    setLoading(true)
    try {
      const data = await api<Contact[]>(`/api/contacts${q ? `?q=${encodeURIComponent(q)}` : ''}`)
      setContacts(data)
    } catch (e) {
      toast({ title: 'Failed to load', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally { setLoading(false) }
  }

  useEffect(() => { const t = setTimeout(refresh, 200); return () => clearTimeout(t) }, [q])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contacts</h1>
          <p className="text-sm text-muted-foreground">{contacts.length} people</p>
        </div>
        <Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" /> New contact</Button>
      </div>

      <Card className="p-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search contacts..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-8 h-9" />
        </div>
      </Card>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {contacts.map((c) => (
            <Card key={c.id} className="p-4 hover:bg-muted/40 transition-colors cursor-pointer">
              <div className="flex items-start gap-3">
                <Avatar className="h-10 w-10"><AvatarFallback className="bg-primary/15 text-primary text-xs">{initials(`${c.firstName} ${c.lastName}`)}</AvatarFallback></Avatar>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{c.firstName} {c.lastName}</div>
                  <div className="text-xs text-muted-foreground truncate">{c.title ?? '—'}</div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    {c.email && <a href={`mailto:${c.email}`} className="flex items-center gap-1 hover:text-foreground truncate"><Mail className="h-3 w-3" /> <span className="truncate">{c.email}</span></a>}
                  </div>
                  <div className="flex items-center justify-between mt-2 text-xs">
                    <span className="flex items-center gap-1 text-muted-foreground"><Building2 className="h-3 w-3" /> {c.company?.name ?? '—'}</span>
                    <span className="text-muted-foreground">{formatRelative(c.createdAt)}</span>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
