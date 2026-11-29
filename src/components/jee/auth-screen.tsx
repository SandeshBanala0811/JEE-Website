'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LineChart, BookMarked, Target, Loader2, ArrowRight, Sparkles, ShieldCheck } from 'lucide-react'

export function AuthScreen() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [signin, setSignin] = useState({ username: '', password: '' })
  const [signup, setSignup] = useState({ name: '', username: '', password: '', inviteCode: '' })

  const doSignIn = async (username: string, password: string) => {
    setLoading(true)
    const res = await signIn('credentials', { username, password, redirect: false })
    setLoading(false)
    if (res?.error) {
      toast.error('Invalid username or password.')
    } else {
      toast.success('Welcome back!')
      router.refresh()
    }
  }

  const doSignUp = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signup),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Could not create account.')
        setLoading(false)
        return
      }
      await doSignIn(signup.username, signup.password)
    } catch {
      toast.error('Network error. Please try again.')
      setLoading(false)
    }
  }

  const fillDemo = () => {
    setSignin({ username: 'demo', password: 'demo1234' })
    void doSignIn('demo', 'demo1234')
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r bg-[oklch(0.168_0.003_140)] p-10 lg:flex dark:bg-[oklch(0.168_0.003_140)]">
        <div className="bg-grid-faint absolute inset-0" />
        <div className="absolute -left-24 top-1/3 size-[420px] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="absolute -bottom-32 -right-16 size-[380px] rounded-full bg-amber-500/10 blur-[110px]" />
        <div className="relative">
          <BrandMark />
        </div>
        <div className="relative max-w-md">
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-3xl font-semibold leading-tight tracking-tight text-[oklch(0.95_0.002_120)]"
          >
            The command centre for serious JEE aspirants.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="mt-3 text-[15px] leading-relaxed text-[oklch(0.68_0.006_130)]"
          >
            Track every mock, revise every formula, convert every mistake into marks — one workspace for Physics, Chemistry and Mathematics.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.16 }}
            className="mt-8 space-y-4"
          >
            {[
              { icon: LineChart, title: 'Mock analytics that actually teach', desc: 'Score curves, accuracy trends, Main vs Advanced splits.' },
              { icon: BookMarked, title: '750+ curated JEE formulas', desc: 'Searchable library with bookmarks, collections and LaTeX rendering.' },
              { icon: Target, title: 'Revision that compounds', desc: 'Chapter cycles, formula sheets, due-dates and goal tracking.' },
            ].map((f) => (
              <div key={f.title} className="flex gap-3">
                <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                  <f.icon className="size-4 text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[oklch(0.93_0.002_120)]">{f.title}</p>
                  <p className="text-[13px] text-[oklch(0.62_0.006_130)]">{f.desc}</p>
                </div>
              </div>
            ))}
          </motion.div>
        </div>
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium tracking-wide text-[oklch(0.85_0.02_155)]">
            <Sparkles className="size-3 text-emerald-400" />
            Made By <span className="font-semibold text-emerald-300">Sandesh</span>
          </span>
          <p className="mt-3 text-xs text-[oklch(0.5_0.006_130)]">
            Built for JEE Main &amp; Advanced aspirants · Physics · Chemistry · Mathematics
          </p>
        </div>
      </div>

      {/* Auth panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="w-full max-w-[400px]">
          <div className="mb-8 lg:hidden">
            <BrandMark />
          </div>
          <h2 className="text-xl font-semibold tracking-tight">Sign in to ApexJEE</h2>
          <p className="mt-1 text-sm text-muted-foreground">Your data stays in your account — always available after refresh.</p>

          <Tabs defaultValue="signin" className="mt-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Create account</TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="mt-5 space-y-4">
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault()
                  void doSignIn(signin.username, signin.password)
                }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="si-username">Username</Label>
                  <Input
                    id="si-username"
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="e.g. arjun07"
                    value={signin.username}
                    onChange={(e) => setSignin({ ...signin, username: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="si-password">Password</Label>
                  <Input
                    id="si-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="Your password"
                    value={signin.password}
                    onChange={(e) => setSignin({ ...signin, password: e.target.value })}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
                  Sign in
                </Button>
              </form>
              <button
                onClick={fillDemo}
                className="group flex w-full items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                <Sparkles className="size-3.5 text-amber-500" />
                Explore the demo account with pre-loaded data
              </button>
            </TabsContent>

            <TabsContent value="signup" className="mt-5 space-y-4">
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault()
                  void doSignUp()
                }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="su-name">Full name</Label>
                  <Input
                    id="su-name"
                    required
                    placeholder="e.g. Priya Sharma"
                    value={signup.name}
                    onChange={(e) => setSignup({ ...signup, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="su-username">Username</Label>
                  <Input
                    id="su-username"
                    type="text"
                    required
                    autoComplete="username"
                    minLength={3}
                    maxLength={24}
                    pattern="[a-zA-Z0-9][a-zA-Z0-9._-]{2,23}"
                    placeholder="e.g. arjun07"
                    value={signup.username}
                    onChange={(e) => setSignup({ ...signup, username: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">3-24 characters — letters, numbers, dot, underscore or hyphen. You will sign in with this.</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="su-password">Password</Label>
                  <Input
                    id="su-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={signup.password}
                    onChange={(e) => setSignup({ ...signup, password: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">Minimum 8 characters.</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="su-invite">Invite code</Label>
                  <Input
                    id="su-invite"
                    type="text"
                    required
                    placeholder="Ask Sandesh for the code"
                    value={signup.inviteCode}
                    onChange={(e) => setSignup({ ...signup, inviteCode: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">Sign-ups are invite-only — get the current code from the admin.</p>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
                  Create account
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="mt-8 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5" />
            Passwords are salted &amp; hashed. Data is stored per-account in a secure database.
          </div>

          <div className="mt-4 flex items-center justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/5 px-3 py-1 text-[11px] font-medium tracking-wide text-muted-foreground">
              <Sparkles className="size-3 text-primary" />
              Made By <span className="font-semibold text-primary">Sandesh</span>
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex size-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 shadow-inner">
        <svg viewBox="0 0 32 32" className="size-5">
          <path d="M8 24 16 8l8 16h-4.2L16 15.6 12.2 24z" fill="#10b981" />
        </svg>
      </div>
      <div>
        <p className="text-[15px] font-semibold tracking-tight text-[oklch(0.95_0.002_120)]">
          Apex<span className="text-emerald-400">JEE</span>
        </p>
        <p className="text-[11px] text-[oklch(0.58_0.006_130)]">JEE Command Centre</p>
      </div>
    </div>
  )
}
