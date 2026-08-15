'use client'
import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-context'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sparkles, Mail, Lock, Loader2, TrendingUp, Target, Zap } from 'lucide-react'
import { AdSquare } from '@/components/adsense-ad'

export function LoginView() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [hintEmail, setHintEmail] = useState('')

  useEffect(() => {
    // Fetch the expected email for the placeholder hint
    api<{ email: string }>('/api/auth/login').then((res) => setHintEmail(res.email)).catch(() => {})
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Please enter both email and password')
      return
    }
    setError(null)
    setLoading(true)
    const res = await login(email, password)
    setLoading(false)
    if (!res.ok) {
      setError(res.error ?? 'Login failed')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-muted/40 via-background to-primary/5 p-4">
      {/* Decorative background */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-primary/10 blur-3xl rounded-full -translate-x-1/3 -translate-y-1/3" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-info/10 blur-3xl rounded-full translate-x-1/3 translate-y-1/3" />

      <div className="relative w-full max-w-md space-y-6">
        {/* Brand */}
        <div className="text-center space-y-3">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold text-xl shadow-float">
            C
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Creed CRM</h1>
            <p className="text-sm text-muted-foreground">AI-native sales operating system</p>
          </div>
        </div>

        {/* Login card */}
        <Card className="p-6 shadow-card">
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold">Sign in</h2>
              <p className="text-xs text-muted-foreground">Enter your credentials to access the dashboard</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs font-medium">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={hintEmail || 'you@example.com'}
                  className="pl-9 h-10"
                  autoComplete="email"
                  autoFocus
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs font-medium">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pl-9 h-10"
                  autoComplete="current-password"
                />
              </div>
            </div>

            {error && (
              <div className="text-sm text-destructive bg-destructive/5 border border-destructive/20 rounded-lg p-2.5">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full h-10 gap-1.5" disabled={loading}>
              {loading ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Signing in...</>
              ) : (
                <><Sparkles className="h-4 w-4" /> Sign in</>
              )}
            </Button>
          </form>
        </Card>

        {/* Feature highlights */}
        <div className="grid grid-cols-3 gap-3">
          <Feature icon={Target} label="Lead Gen" />
          <Feature icon={TrendingUp} label="Forecast" />
          <Feature icon={Zap} label="AI Assistant" />
        </div>

        {/* AdSense ad on login page */}
        <AdSquare className="rounded-lg overflow-hidden border" />

        <p className="text-center text-xs text-muted-foreground">
          Creed CRM v2 · ByeWind theme · Powered by VectorEngine AI
        </p>
      </div>
    </div>
  )
}

function Feature({ icon: Icon, label }: { icon: typeof Target; label: string }) {
  return (
    <Card className="p-3 flex flex-col items-center gap-1.5 border-0 bg-muted/30">
      <Icon className="h-4 w-4 text-primary" />
      <span className="text-[10px] font-medium text-muted-foreground">{label}</span>
    </Card>
  )
}
