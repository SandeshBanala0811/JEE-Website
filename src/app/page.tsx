'use client'

import { useSession } from 'next-auth/react'
import { AuthScreen } from '@/components/jee/auth-screen'
import { AppShell } from '@/components/jee/app-shell'
import { Loader2 } from 'lucide-react'
import { Logo } from '@/components/jee/sidebar'

export default function Home() {
  const { status } = useSession()

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
        <Logo />
        <Loader2 className="size-5 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground">Loading your command centre…</p>
      </div>
    )
  }

  return status === 'authenticated' ? <AppShell /> : <AuthScreen />
}
