'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, Mail, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { initials, formatRelative } from '@/lib/crm'

interface UserRow {
  id: string; email: string; name: string | null; role: string; status: string;
  title: string | null; phone: string | null; timezone: string;
  lastLoginAt: string | null; createdAt: string;
}

export function UsersView() {
  const [items, setItems] = useState<UserRow[]>([])
  const [loading, setLoading] = useState(true)
  useEffect(() => { api<UserRow[]>('/api/users').then(setItems).finally(() => setLoading(false)) }, [])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Team</h1>
          <p className="text-sm text-muted-foreground">{items.length} members</p>
        </div>
        <Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" /> Invite</Button>
      </div>

      {loading ? <Skeleton className="h-64" /> : (
        <Card className="p-0 divide-y">
          {items.map((u) => (
            <div key={u.id} className="p-4 flex items-center gap-3">
              <Avatar className="h-10 w-10"><AvatarFallback className="bg-primary/15 text-primary text-xs">{initials(u.name)}</AvatarFallback></Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{u.name ?? 'Unnamed'}</span>
                  <Badge variant="outline" className="capitalize text-xs"><Shield className="h-3 w-3 mr-1" />{u.role}</Badge>
                  <Badge variant={u.status === 'active' ? 'default' : 'secondary'} className="capitalize text-xs">{u.status}</Badge>
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                  <Mail className="h-3 w-3" /> {u.email}
                  {u.title && <><span>·</span><span>{u.title}</span></>}
                  {u.lastLoginAt && <><span>·</span><span>last login {formatRelative(u.lastLoginAt)}</span></>}
                </div>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}
