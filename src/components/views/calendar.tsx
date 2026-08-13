'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Calendar, Plus, Video, MapPin } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface CalEvent {
  id: string; title: string; description: string | null; startAt: string; endAt: string;
  location: string | null; meetUrl: string | null; source: string;
  contact?: { firstName: string; lastName: string; email: string | null } | null
}

export function CalendarView() {
  const [items, setItems] = useState<CalEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ title: '', startAt: '', endAt: '', description: '', location: '', meetUrl: '' })
  const { toast } = useToast()

  const refresh = async () => {
    setLoading(true)
    try { setItems(await api<CalEvent[]>('/api/calendar?upcoming=true')) }
    catch (e) { toast({ title: 'Failed', description: e.message, variant: 'destructive' }) }
    finally { setLoading(false) }
  }
  useEffect(() => { refresh() }, [])

  const create = async () => {
    try {
      await api('/api/calendar/create', { method: 'POST', body: JSON.stringify(form) })
      toast({ title: 'Event created' })
      setForm({ title: '', startAt: '', endAt: '', description: '', location: '', meetUrl: '' })
      setCreating(false); refresh()
    } catch (e) {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' })
    }
  }

  // Group by day
  const grouped = items.reduce<Record<string, CalEvent[]>>((acc, e) => {
    const day = new Date(e.startAt).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
    if (!acc[day]) acc[day] = []
    acc[day].push(e)
    return acc
  }, {})

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Calendar</h1>
          <p className="text-sm text-muted-foreground">{items.length} upcoming events</p>
        </div>
        <Button size="sm" onClick={() => setCreating(true)} className="gap-1.5"><Plus className="h-4 w-4" /> Schedule</Button>
      </div>

      {creating && (
        <Card className="p-4 space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <Label>Title *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div><Label>Start *</Label><Input type="datetime-local" value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} /></div>
            <div><Label>End *</Label><Input type="datetime-local" value={form.endAt} onChange={(e) => setForm({ ...form, endAt: e.target.value })} /></div>
            <div><Label>Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
            <div><Label>Meet URL</Label><Input value={form.meetUrl} onChange={(e) => setForm({ ...form, meetUrl: e.target.value })} placeholder="https://meet.google.com/..." /></div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
            <Button onClick={create} disabled={!form.title || !form.startAt || !form.endAt}>Create event</Button>
          </div>
        </Card>
      )}

      {loading ? <Skeleton className="h-96" /> : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([day, events]) => (
            <div key={day}>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{day}</div>
              <Card className="p-0 divide-y">
                {events.map((e) => (
                  <div key={e.id} className="p-3 flex items-center gap-3">
                    <div className="text-center w-14 shrink-0">
                      <div className="text-sm font-bold">{new Date(e.startAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</div>
                      <div className="text-[10px] text-muted-foreground">{new Date(e.endAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">{e.title}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                        {e.meetUrl && <a href={e.meetUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-foreground"><Video className="h-3 w-3" /> Join</a>}
                        {e.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {e.location}</span>}
                        {e.contact && <span>· {e.contact.firstName} {e.contact.lastName}</span>}
                      </div>
                    </div>
                    <Badge variant="outline" className="capitalize text-xs">{e.source}</Badge>
                  </div>
                ))}
              </Card>
            </div>
          ))}
          {items.length === 0 && (
            <Card className="p-10 text-center text-muted-foreground">
              <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
              No upcoming events. Schedule one to get started.
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
