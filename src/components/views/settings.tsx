'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { Save, User, Globe, Clock } from 'lucide-react'

interface Profile {
  id: string; email: string; name: string | null; role: string; status: string;
  title: string | null; phone: string | null; timezone: string; avatarUrl: string | null;
  createdAt: string;
}

const TIMEZONES = ['Asia/Karachi', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Tokyo', 'Europe/London', 'Europe/Paris', 'America/New_York', 'America/Los_Angeles', 'UTC']

export function SettingsView() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  useEffect(() => { api<Profile>('/api/settings').then(setProfile).finally(() => setLoading(false)) }, [])

  const save = async () => {
    if (!profile) return
    setSaving(true)
    try {
      await api('/api/settings', { method: 'PATCH', body: JSON.stringify({ name: profile.name, title: profile.title, phone: profile.phone, timezone: profile.timezone }) })
      toast({ title: 'Settings saved' })
    } catch (e) { toast({ title: 'Failed', description: e.message, variant: 'destructive' }) }
    finally { setSaving(false) }
  }

  if (loading) return <Skeleton className="h-96" />
  if (!profile) return <div className="p-6">Failed to load profile</div>

  return (
    <div className="space-y-4 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your profile and preferences</p>
      </div>

      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium"><User className="h-4 w-4" /> Profile</div>

        <div>
          <Label>Email</Label>
          <Input value={profile.email} disabled className="bg-muted/40" />
        </div>
        <div>
          <Label>Display name</Label>
          <Input value={profile.name ?? ''} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
        </div>
        <div>
          <Label>Title</Label>
          <Input value={profile.title ?? ''} onChange={(e) => setProfile({ ...profile, title: e.target.value })} placeholder="Founder / Head of Sales" />
        </div>
        <div>
          <Label>Phone</Label>
          <Input value={profile.phone ?? ''} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
        </div>
        <div>
          <Label className="flex items-center gap-1.5"><Globe className="h-3 w-3" /> Timezone</Label>
          <Select value={profile.timezone} onValueChange={(v) => setProfile({ ...profile, timezone: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {TIMEZONES.map((tz) => <SelectItem key={tz} value={tz}>{tz}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <Button onClick={save} disabled={saving} className="gap-1.5">
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save changes'}
        </Button>
      </Card>

      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium"><Clock className="h-4 w-4" /> Account</div>
        <div className="text-sm text-muted-foreground">
          <div>Member since: {new Date(profile.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
          <div>Role: <span className="capitalize font-medium text-foreground">{profile.role}</span></div>
          <div>Plan: <span className="font-medium text-foreground">Hobby</span> · <a href="#" className="text-primary hover:underline">Upgrade</a></div>
        </div>
      </Card>
    </div>
  )
}
