'use client'
import {
  LayoutDashboard, Users, Building2, Target, GitBranch, Calendar, Mail,
  CreditCard, Plug, Webhook, ScrollText, UsersRound, FileText, ArrowUpDown,
  Settings, Sparkles, BarChart3, Bell, Search, Wand2, TrendingUp, Send,
  ChevronLeft, ChevronRight, X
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
import { useState } from 'react'

interface NavItem {
  id: ViewId
  label: string
  icon: React.ComponentType<{ className?: string }>
  group: 'main' | 'sales' | 'comms' | 'system'
}

const NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'main' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, group: 'main' },
  { id: 'leads', label: 'Leads', icon: Target, group: 'sales' },
  { id: 'lead-generator', label: 'Lead Generator', icon: Wand2, group: 'sales' },
  { id: 'pipeline', label: 'Pipeline', icon: GitBranch, group: 'sales' },
  { id: 'forecast', label: 'Forecast', icon: TrendingUp, group: 'sales' },
  { id: 'contacts', label: 'Contacts', icon: Users, group: 'sales' },
  { id: 'companies', label: 'Companies', icon: Building2, group: 'sales' },
  { id: 'campaigns', label: 'Campaigns', icon: BarChart3, group: 'sales' },
  { id: 'followups', label: 'Follow-ups', icon: Bell, group: 'sales' },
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

export function Sidebar({ collapsed, onToggleCollapse }: { collapsed: boolean; onToggleCollapse: () => void }) {
  const { view, navigate } = useRouter()
  const groups = ['main', 'sales', 'comms', 'system'] as const

  return (
    <aside className={cn(
      "hidden md:flex shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground transition-all duration-200",
      collapsed ? "w-16" : "w-60"
    )}>
      {/* Brand */}
      <div className="flex items-center gap-2 px-4 h-16 border-b border-sidebar-border shrink-0">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm shrink-0">
          C
        </div>
        {!collapsed && (
          <div className="leading-tight flex-1 min-w-0">
            <div className="font-semibold tracking-tight text-sm">Creed CRM</div>
            <div className="text-[10px] text-muted-foreground">AI-native sales OS</div>
          </div>
        )}
        <button
          onClick={onToggleCollapse}
          className="text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded p-1 transition-colors"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {groups.map((g) => (
          <div key={g} className="mb-3">
            {!collapsed && (
              <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground/70 font-medium">
                {GROUP_LABELS[g]}
              </div>
            )}
            <div className="space-y-0.5">
              {NAV.filter((n) => n.group === g).map((n) => {
                const Icon = n.icon
                const active = view === n.id
                return (
                  <button
                    key={n.id}
                    onClick={() => navigate(n.id)}
                    title={collapsed ? n.label : undefined}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors group',
                      collapsed && 'justify-center px-2',
                      active
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                        : 'text-sidebar-foreground/70 hover:bg-muted/60 hover:text-foreground'
                    )}
                  >
                    <Icon className={cn("h-4 w-4 shrink-0", active && "text-primary")} />
                    {!collapsed && <span className="truncate">{n.label}</span>}
                    {!collapsed && (n.id === 'ai' || n.id === 'lead-generator' || n.id === 'forecast') && (
                      <Badge variant="default" className="ml-auto h-5 text-[9px] px-1.5 font-medium">NEW</Badge>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="border-t border-sidebar-border p-3 shrink-0">
          <div className="rounded-lg bg-muted/40 p-2.5 text-[11px]">
            <div className="flex items-center gap-1.5 text-foreground/80 font-medium mb-0.5">
              <Sparkles className="h-3 w-3 text-primary" /> AI credits
            </div>
            <div className="text-muted-foreground">Unlimited · GLM-4.6</div>
          </div>
        </div>
      )}
    </aside>
  )
}

export function TopBar({ user, onToggleMobileSidebar }: { user: { name: string | null; email: string } | null; onToggleMobileSidebar?: () => void }) {
  const { view, navigate } = useRouter()
  const [searchValue, setSearchValue] = useState('')

  // Map view to breadcrumb label
  const breadcrumbLabels: Record<string, string> = {
    dashboard: 'Dashboard',
    analytics: 'Analytics',
    leads: 'Leads',
    'lead-generator': 'Lead Generator',
    pipeline: 'Pipeline',
    forecast: 'Forecast',
    contacts: 'Contacts',
    companies: 'Companies',
    campaigns: 'Campaigns',
    followups: 'Follow-ups',
    ai: 'AI Assistant',
    emails: 'Emails',
    calendar: 'Calendar',
    payments: 'Payments',
    templates: 'Templates',
    integrations: 'Integrations',
    webhooks: 'Webhooks',
    audit: 'Audit Log',
    users: 'Users',
    import: 'Import',
    export: 'Export',
    settings: 'Settings',
  }
  const currentLabel = breadcrumbLabels[view] ?? 'Dashboard'

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 md:px-6">
      {/* Mobile menu toggle */}
      {onToggleMobileSidebar && (
        <Button variant="ghost" size="icon" className="md:hidden" onClick={onToggleMobileSidebar}>
          <X className="h-4 w-4" />
        </Button>
      )}

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Dashboards</span>
        <span className="text-muted-foreground/50">/</span>
        <span className="font-medium text-foreground">{currentLabel}</span>
      </div>

      {/* Search — center/right */}
      <div className="flex-1 flex justify-end max-w-md ml-auto">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchValue.trim()) {
                navigate('leads', { q: searchValue })
              }
            }}
            className="pl-9 pr-12 h-9 bg-muted/50 border-0 focus-visible:ring-1 focus-visible:bg-background"
          />
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded border border-border">
            /
          </kbd>
        </div>
      </div>

      {/* Action icons */}
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" onClick={() => navigate('ai')} className="gap-1.5 text-primary hidden sm:flex">
          <Sparkles className="h-4 w-4" /> Ask AI
        </Button>
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-full hover:bg-muted/60 px-1 py-1 pr-2 transition-colors">
              <Avatar className="h-7 w-7">
                <AvatarFallback className="bg-primary/10 text-primary text-xs">
                  {initials(user?.name)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden sm:block text-sm font-medium">{user?.name ?? 'User'}</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <span className="text-sm font-medium leading-none">{user?.name ?? 'User'}</span>
                <span className="text-xs leading-none text-muted-foreground">{user?.email}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate('settings')}>Settings</DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('audit')}>Audit log</DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('integrations')}>Integrations</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-muted-foreground" disabled>Hobby plan</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
