'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { AuthScreen } from '@/components/jee/auth-screen'
import { Loader2 } from 'lucide-react'
import { Logo } from '@/components/jee/sidebar'
import { VIEW_TITLES, type ViewId } from '@/lib/store'

export default function Home() {
  const { status } = useSession()
  const router = useRouter()

  // Logged-in users go straight into the app. Old hash URLs from before the
  // route migration (e.g. /#/formulas) are redirected to their real routes.
  useEffect(() => {
    if (status !== 'authenticated') return
    const legacy = window.location.hash.replace(/^#\/?/, '') as ViewId
    const target =
      legacy && legacy in VIEW_TITLES && legacy !== 'dashboard' ? `/${legacy}` : '/dashboard'
    router.replace(target)
  }, [status, router])

  if (status === 'loading' || status === 'authenticated') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
        <Logo />
        <Loader2 className="size-5 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground">Loading your command centre…</p>
      </div>
    )
  }

  return <AuthScreen />
}
