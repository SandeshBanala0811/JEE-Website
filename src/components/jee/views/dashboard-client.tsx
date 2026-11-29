'use client'

import { useRouter } from 'next/navigation'
import { DashboardView } from '@/components/jee/views/dashboard'
import type { ViewId } from '@/lib/store'

/**
 * Client wrapper for the dashboard page. The page itself is a server
 * component (Phase 3 prefetch), but DashboardView needs a client-side
 * router for its quick-navigation buttons.
 */
export function DashboardClient() {
  const router = useRouter()
  return <DashboardView onNavigate={(v: ViewId) => router.push(`/${v}`)} />
}
