import { PrefetchBoundary } from '@/components/jee/prefetch-boundary'
import { RouteAppShell } from '@/components/jee/route-app-shell'
import { qk } from '@/lib/api-client'
import { getProfile } from '@/lib/server-data'

// Phase 3: the profile is fetched from Prisma once per request here and
// hydrated into the client query cache, so the shell (exam countdown,
// user menu) and every view that reads useProfile() render without waiting
// on a client fetch.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <PrefetchBoundary tasks={[{ key: qk.profile, fetch: getProfile }]}>
      <RouteAppShell>{children}</RouteAppShell>
    </PrefetchBoundary>
  )
}
