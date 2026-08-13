'use client'
import { useEffect, useRef, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Sparkles, Send, User, Wand2, Zap } from 'lucide-react'
import { useRouter } from '@/components/router'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'

interface Msg { role: 'user' | 'assistant'; content: string; ts: number }

const SUGGESTIONS = [
  { icon: Wand2, label: 'Draft a follow-up email for a stalled enterprise lead', prompt: 'Draft a 120-word follow-up email for a stalled enterprise lead (no response in 14 days). Use {{first_name}} and {{company}} placeholders. Tone: warm but assertive.' },
  { icon: Zap, label: 'Suggest 3 next-best-actions for a deal stuck in negotiation', prompt: 'A deal has been stuck in negotiation for 21 days. Suggest 3 concrete next-best-actions the rep should take this week to break the deadlock.' },
  { icon: Sparkles, label: 'Score this lead: mid-market SaaS, $48k, demo requested', prompt: 'Score this lead: industry SaaS, company size 51-200, deal value $48,000, stage "qualified", source "demo-requested", 2 follow-ups completed.' },
  { icon: Wand2, label: 'Write a cold intro for a procurement manager', prompt: 'Write a 90-word cold intro email for a procurement manager at a logistics company. Hook: cost reduction. CTA: 15-min call.' },
]

export function AiAssistantView() {
  const { params } = useRouter()
  const { toast } = useToast()
  const [messages, setMessages] = useState<Msg[]>([])
  const [threadId, setThreadId] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [contextLabel, setContextLabel] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof params.context === 'string') {
      setContextLabel(params.context)
      if (params.context.startsWith('lead:')) {
        setMessages([{ role: 'assistant', content: "I've loaded the context for this lead. Ask me anything — score it, draft a follow-up, suggest next steps, or summarize the deal.", ts: Date.now() }])
      } else if (params.context === 'lead-generator') {
        setMessages([{ role: 'assistant', content: "Lead generator mode! Tell me your ICP (industry, size, region, role) and I'll suggest 5 prospect angles you can pursue.", ts: Date.now() }])
      }
    } else {
      setMessages([{ role: 'assistant', content: "Hi! I'm Creed AI — your built-in sales assistant. I can draft outreach, score leads, summarize deals, suggest next steps, and more. What are you working on?", ts: Date.now() }])
    }
  }, [params.context])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = async (text?: string) => {
    const message = (text ?? input).trim()
    if (!message || loading) return
    setInput('')
    setMessages((m) => [...m, { role: 'user', content: message, ts: Date.now() }])
    setLoading(true)
    try {
      const res = await api<{ threadId: string; content: string }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message, threadId, context: typeof params.context === 'string' ? params.context : undefined }),
      })
      setThreadId(res.threadId)
      setMessages((m) => [...m, { role: 'assistant', content: res.content, ts: Date.now() }])
    } catch (e) {
      toast({ title: 'AI failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" /> AI Assistant
          </h1>
          <p className="text-sm text-muted-foreground">Powered by GLM-4.6 · {contextLabel ? `Context: ${contextLabel}` : 'No context attached'}</p>
        </div>
      </div>

      <Card className="flex-1 flex flex-col p-0 overflow-hidden min-h-[500px]">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={cn('flex gap-3', m.role === 'user' && 'flex-row-reverse')}>
              <Avatar className="h-8 w-8 shrink-0">
                {m.role === 'assistant' ? (
                  <AvatarFallback className="bg-primary/15 text-primary"><Sparkles className="h-4 w-4" /></AvatarFallback>
                ) : (
                  <AvatarFallback className="bg-muted"><User className="h-4 w-4" /></AvatarFallback>
                )}
              </Avatar>
              <div className={cn('rounded-lg p-3 max-w-[80%] whitespace-pre-wrap text-sm', m.role === 'assistant' ? 'bg-muted/50' : 'bg-primary text-primary-foreground')}>
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <Avatar className="h-8 w-8"><AvatarFallback className="bg-primary/15 text-primary"><Sparkles className="h-4 w-4 animate-pulse" /></AvatarFallback></Avatar>
              <div className="rounded-lg p-3 bg-muted/50 text-sm text-muted-foreground">Thinking...</div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {messages.length <= 1 && (
          <div className="px-4 pb-2">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Try one of these</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {SUGGESTIONS.map((s) => {
                const Icon = s.icon
                return (
                  <button key={s.label} onClick={() => send(s.prompt)} className="text-left rounded-lg border p-3 hover:bg-muted/40 transition-colors text-sm">
                    <div className="flex items-start gap-2">
                      <Icon className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                      <span>{s.label}</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="border-t p-3 flex gap-2">
          <Input
            placeholder="Ask anything — drafts, scoring, summaries, strategy..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            disabled={loading}
          />
          <Button onClick={() => send()} disabled={loading || !input.trim()} size="icon">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </div>
  )
}
