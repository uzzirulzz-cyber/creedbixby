'use client'
import { useEffect, useState } from 'react'
import { ViewRouterProvider, useRouter } from '@/components/router'
import { AuthProvider, useAuth } from '@/components/auth-context'
import { Sidebar, TopBar } from '@/components/layout/sidebar'
import { DashboardView } from '@/components/views/dashboard'
import { LeadsView, CreateLeadDialog } from '@/components/views/leads'
import { LeadGeneratorView } from '@/components/views/lead-generator'
import { LeadDetailView } from '@/components/views/lead-detail'
import { PipelineView } from '@/components/views/pipeline'
import { ForecastView } from '@/components/views/forecast'
import { ContactsView } from '@/components/views/contacts'
import { CompaniesView } from '@/components/views/companies'
import { CampaignsView } from '@/components/views/campaigns'
import { FollowUpsView } from '@/components/views/followups'
import { TemplatesView } from '@/components/views/templates'
import { AnalyticsView } from '@/components/views/analytics'
import { AiAssistantView } from '@/components/views/ai-assistant'
import { EmailsView } from '@/components/views/emails'
import { PaymentsView } from '@/components/views/payments'
import { CalendarView } from '@/components/views/calendar'
import { IntegrationsView } from '@/components/views/integrations'
import { WebhooksView } from '@/components/views/webhooks'
import { AuditView } from '@/components/views/audit'
import { UsersView } from '@/components/views/users'
import { ImportView } from '@/components/views/import'
import { ExportView } from '@/components/views/export'
import { SettingsView } from '@/components/views/settings'
import { LoginView } from '@/components/views/login'
import { api } from '@/lib/api-client'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Loader2 } from 'lucide-react'

function CurrentView() {
  const { view, params } = useRouter()
  if (view === 'leads' && typeof params.detailId === 'string') {
    return <LeadDetailView leadId={params.detailId as string} />
  }
  switch (view) {
    case 'dashboard': return <DashboardView />
    case 'leads': return <LeadsView />
    case 'lead-generator': return <LeadGeneratorView />
    case 'pipeline': return <PipelineView />
    case 'forecast': return <ForecastView />
    case 'contacts': return <ContactsView />
    case 'companies': return <CompaniesView />
    case 'campaigns': return <CampaignsView />
    case 'followups': return <FollowUpsView />
    case 'templates': return <TemplatesView />
    case 'analytics': return <AnalyticsView />
    case 'ai': return <AiAssistantView />
    case 'emails': return <EmailsView />
    case 'payments': return <PaymentsView />
    case 'calendar': return <CalendarView />
    case 'integrations': return <IntegrationsView />
    case 'webhooks': return <WebhooksView />
    case 'audit': return <AuditView />
    case 'users': return <UsersView />
    case 'import': return <ImportView />
    case 'export': return <ExportView />
    case 'settings': return <SettingsView />
    default: return <DashboardView />
  }
}

function Shell() {
  const { authenticated, email, logout } = useAuth()
  const [user, setUser] = useState<{ name: string | null; email: string } | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    // Use the auth email, or fall back to fetching from settings
    if (email) {
      setUser({ name: 'Bixx Demo', email })
    } else {
      api<{ name: string | null; email: string }>('/api/settings').then(setUser).catch(() => setUser({ name: 'Bixx Demo', email: 'pbdigi@outlook.com' }))
    }
  }, [email])

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed(!collapsed)} />

      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-64">
          <Sidebar collapsed={false} onToggleCollapse={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar user={user} onToggleMobileSidebar={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 md:p-6 max-w-[1600px] w-full mx-auto">
          <CurrentView />
        </main>
        <footer className="mt-auto border-t py-3 px-6 text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
          <span>Creed CRM v2 · ByeWind theme</span>
          <div className="flex items-center gap-3">
            <span>Next.js 16 · GLM-4.5 · Prisma + shadcn/ui</span>
            <button onClick={logout} className="text-primary hover:underline">Sign out</button>
          </div>
        </footer>
      </div>
    </div>
  )
}

function App() {
  const { authenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!authenticated) {
    return <LoginView />
  }

  return <Shell />
}

export default function Home() {
  return (
    <AuthProvider>
      <ViewRouterProvider>
        <App />
      </ViewRouterProvider>
    </AuthProvider>
  )
}
