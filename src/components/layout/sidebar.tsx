'use client'
import {
  LayoutDashboard, Users, Building2, Target, GitBranch, Calendar, Mail,
  CreditCard, Plug, Webhook, ScrollText, UsersRound, FileText, ArrowUpDown,
  Settings, Sparkles, BarChart3, Bell, Search, Wand2, TrendingUp, Send
} from 'lucide-react'
import { useRouter, type ViewId } from '@/components/router'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ThemeToggle } from '@/components/theme-toggle'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { initials } from '@/lib/crm'

interface NavItem {
  id: ViewId
  label: string
  icon: React.ComponentType<{ className?: string }>
  group: 'main' | 'sales' | 'comms' | 'system'
}

const NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'main' },
  { id: 'leads', label: 'Leads', icon: Target, group: 'sales' },
  { id: 'lead-generator', label: 'Lead Generator', icon: Wand2, group: 'sales' },
  { id: 'pipeline', label: 'Pipeline', icon: GitBranch, group: 'sales' },
  { id: 'forecast', label: 'Forecast', icon: TrendingUp, group: 'sales' },
  { id: 'contacts', label: 'Contacts', icon: Users, group: 'sales' },
  { id: 'companies', label: 'Companies', icon: Building2, group: 'sales' },
  { id: 'campaigns', label: 'Campaigns', icon: BarChart3, group: 'sales' },
  { id: 'followups', label: 'Follow-ups', icon: Bell, group: 'sales' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, group: 'main' },
  { id: 'ai', label: 'AI Assistant', icon: Sparkles, group: 'comms' },
  { id: 'emails', label: 'Emails', icon: Mail, group: 'comms' },
  { id: 'calendar', label: 'Calendar', icon: Calendar, group: 'comms' },
  { id: 'payments', label: 'Payments', icon: CreditCard, group: 'comms' },
  { id: 'templates', label: 'Templates', icon: FileText, group: 'comms' },
  { id: 'integrations', label: 'Integrations', icon: Plug, group: 'system' },
  { id: 'webhooks', label: 'Webhooks', icon: Webhook, group: 'system' },
  { id: 'audit', label: 'Audit Log', icon: ScrollText, group: 'system' },
  { id: 'users', label: 'Users', icon: UsersRound, group: 'system' },
  { id: 'import', label: 'Import', icon: ArrowUpDown, group: 'system' },
  { id: 'export', label: 'Export', icon: ArrowUpDown, group: 'system' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'system' },
]

const GROUP_LABELS: Record<NavItem['group'], string> = {
  main: 'Overview',
  sales: 'Sales',
  comms: 'Comms & AI',
  system: 'System',
}

export function Sidebar() {
  const { view, navigate } = useRouter()
  const groups = ['main', 'sales', 'comms', 'system'] as const
  return (
    <aside className="hidden md:flex w-64 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2 px-5 py-5 border-b border-sidebar-border">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">
          C
        </div>
        <div className="leading-tight">
          <div className="font-semibold tracking-tight">Creed CRM</div>
          <div className="text-[11px] text-muted-foreground">v2 — AI-native</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {groups.map((g) => (
          <div key={g} className="mb-3">
            <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground/70">{GROUP_LABELS[g]}</div>
            <div className="space-y-0.5">
              {NAV.filter((n) => n.group === g).map((n) => {
                const Icon = n.icon
                const active = view === n.id
                return (
                  <button
                    key={n.id}
                    onClick={() => navigate(n.id)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors',
                      active
                        ? 'bg-sidebar-primary text-sidebar-primary-foreground font-medium'
                        : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{n.label}</span>
                    {(n.id === 'ai' || n.id === 'lead-generator' || n.id === 'forecast') && <Badge variant="default" className="ml-auto h-5 text-[10px] px-1.5">NEW</Badge>}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <div className="rounded-md bg-sidebar-accent/40 p-2 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-1.5 text-foreground/80 font-medium mb-0.5">
            <Sparkles className="h-3 w-3 text-primary" /> AI credits
          </div>
          Unlimited · GLM-4.6
        </div>
      </div>
    </aside>
  )
}

export function TopBar({ user }: { user: { name: string | null; email: string } | null }) {
  const { navigate } = useRouter()
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 md:px-6">
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search leads, contacts, companies..."
            className="pl-8 h-9 bg-muted/50 border-0 focus-visible:ring-1"
            onKeyDown={(e) => {
              if (e.key === 'Enter') navigate('leads', { q: (e.target as HTMLInputElement).value })
            }}
          />
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <Button variant="ghost" size="sm" onClick={() => navigate('ai')} className="gap-1.5 text-primary">
          <Sparkles className="h-4 w-4" /> Ask AI
        </Button>
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-full hover:bg-muted/60 px-1 py-1 pr-2">
              <Avatar className="h-7 w-7"><AvatarFallback className="bg-primary/15 text-primary text-xs">{initials(user?.name)}</AvatarFallback></Avatar>
              <span className="hidden sm:block text-sm">{user?.name ?? 'User'}</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>{user?.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate('settings')}>Settings</DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('audit')}>Audit log</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-muted-foreground">Hobby plan</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
