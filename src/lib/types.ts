// Shared types — mirror Prisma models but usable in client code without pulling @prisma/client

export type Role = 'owner' | 'admin' | 'member' | 'viewer'
export type UserStatus = 'active' | 'suspended' | 'invited'

export interface User {
  id: string
  email: string
  name: string | null
  avatarUrl: string | null
  role: Role
  status: UserStatus
  title: string | null
  phone: string | null
  timezone: string
  lastLoginAt: string | null
  createdAt: string
}

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'

export interface Lead {
  id: string
  name: string
  email: string | null
  phone: string | null
  company: string | null
  companyId: string | null
  contactId: string | null
  status: LeadStatus
  stage: string
  value: number
  currency: string
  probability: number
  source: string | null
  ownerId: string | null
  assigneeId: string | null
  expectedCloseDate: string | null
  tags: string[]
  notes: string | null
  aiScore: number | null
  aiSummary: string | null
  createdAt: string
  updatedAt: string
  owner?: Pick<User, 'id' | 'name' | 'email'> | null
  assignee?: Pick<User, 'id' | 'name' | 'email'> | null
  companyRel?: { id: string; name: string } | null
  contact?: { id: string; firstName: string; lastName: string; email: string | null } | null
}

export interface Company {
  id: string
  name: string
  website: string | null
  industry: string | null
  size: string | null
  revenue: string | null
  phone: string | null
  address: string | null
  city: string | null
  country: string | null
  description: string | null
  tags: string[]
  ownerId: string | null
  createdAt: string
  updatedAt: string
  owner?: Pick<User, 'id' | 'name' | 'email'> | null
}

export interface Contact {
  id: string
  firstName: string
  lastName: string
  email: string | null
  phone: string | null
  title: string | null
  companyId: string | null
  ownerId: string | null
  source: string | null
  tags: string[]
  linkedin: string | null
  twitter: string | null
  createdAt: string
  updatedAt: string
  company?: { id: string; name: string } | null
  owner?: Pick<User, 'id' | 'name' | 'email'> | null
}

export interface Campaign {
  id: string
  name: string
  description: string | null
  channel: 'email' | 'sms' | 'whatsapp' | 'social' | 'multi'
  status: 'draft' | 'active' | 'paused' | 'completed' | 'archived'
  startDate: string | null
  endDate: string | null
  budget: number | null
  spent: number
  ownerId: string | null
  createdAt: string
  updatedAt: string
}

export interface FollowUp {
  id: string
  leadId: string | null
  contactId: string | null
  ownerId: string | null
  type: 'call' | 'email' | 'meeting' | 'task' | 'note'
  title: string
  body: string | null
  dueAt: string
  completedAt: string | null
  status: 'pending' | 'done' | 'snoozed' | 'cancelled'
  createdAt: string
  updatedAt: string
  lead?: { id: string; name: string } | null
  contact?: { id: string; firstName: string; lastName: string } | null
  owner?: Pick<User, 'id' | 'name' | 'email'> | null
}

export interface Task {
  id: string
  title: string
  body: string | null
  leadId: string | null
  ownerId: string | null
  priority: 'low' | 'medium' | 'high' | 'urgent'
  status: 'todo' | 'in_progress' | 'done' | 'blocked'
  dueAt: string | null
  createdAt: string
  updatedAt: string
}

export interface Template {
  id: string
  name: string
  category: 'email' | 'sms' | 'call_script' | 'proposal'
  subject: string | null
  body: string
  variables: string[]
  createdAt: string
  updatedAt: string
}

export interface AiThread {
  id: string
  title: string
  context: string | null
  createdAt: string
  updatedAt: string
  messages?: AiMessage[]
}

export interface AiMessage {
  id: string
  threadId: string
  role: 'user' | 'assistant' | 'system'
  content: string
  meta: Record<string, unknown>
  tokens: number
  createdAt: string
}

export interface EmailLog {
  id: string
  to: string
  from: string
  subject: string
  body: string
  status: 'queued' | 'sent' | 'delivered' | 'bounced' | 'opened' | 'clicked' | 'failed'
  provider: string
  contactId: string | null
  messageId: string | null
  error: string | null
  sentAt: string | null
  openedAt: string | null
  createdAt: string
}

export interface Payment {
  id: string
  leadId: string | null
  amount: number
  currency: string
  status: 'pending' | 'succeeded' | 'failed' | 'refunded'
  provider: string
  providerPaymentId: string | null
  invoiceUrl: string | null
  description: string | null
  createdAt: string
  updatedAt: string
}

export interface CalendarEvent {
  id: string
  title: string
  description: string | null
  startAt: string
  endAt: string
  location: string | null
  meetUrl: string | null
  contactId: string | null
  source: 'manual' | 'google' | 'outlook'
  providerEventId: string | null
  createdAt: string
  updatedAt: string
}

export interface AuditLog {
  id: string
  userId: string | null
  action: string
  entity: string
  entityId: string | null
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  ip: string | null
  createdAt: string
  user?: Pick<User, 'id' | 'name' | 'email'> | null
}

export interface Notification {
  id: string
  type: 'info' | 'success' | 'warning' | 'error'
  title: string
  body: string | null
  read: boolean
  link: string | null
  createdAt: string
}

export interface WebhookConfig {
  id: string
  url: string
  event: string
  active: boolean
  lastFiredAt: string | null
  lastStatus: number | null
}

export interface IntegrationConfig {
  id: string
  provider: string
  status: 'connected' | 'disconnected' | 'error'
  config: Record<string, unknown>
  lastSyncAt: string | null
}

// ─── Dashboard aggregates ───────────────────────────────────────────────────────

export interface DashboardStats {
  totalLeads: number
  newLeadsWeek: number
  openDealsValue: number
  wonDealsValue: number
  wonDealsCount: number
  lostDealsCount: number
  conversionRate: number
  avgDealSize: number
  activeCampaigns: number
  pendingFollowUps: number
  overdueFollowUps: number
}

export interface PipelineStageData {
  stage: string
  label: string
  count: number
  value: number
  color: string
}

export interface TimeSeriesPoint {
  date: string
  leads: number
  won: number
  revenue: number
}

export interface ActivityItem {
  id: string
  type: 'lead' | 'deal' | 'followup' | 'email' | 'payment' | 'note' | 'task'
  description: string
  actor: string
  at: string
  meta?: Record<string, unknown>
}
