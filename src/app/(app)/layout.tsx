import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query'
import { RouteAppShell } from '@/components/jee/route-app-shell'
import { qk } from '@/lib/api-client'
import { getProfile } from '@/lib/server-data'

// Phase 3: the profile is fetched from Prisma once per request here and
// hydrated into the client query cache, so the shell (exam countdown,
// user menu) and every view that reads useProfile() render without waiting
// on a client fetch.
//
// The await happens directly in the layout (not inside an async child
// component) so the shell renders in the same RSC pass as the layout. An
// async boundary component around the shell made React assign radix useId
// values from a different tree context on the server than on the client,
// producing intermittent "hydrated but some attributes..." warnings on the
// sheet trigger / dialog titles.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })
  await queryClient.prefetchQuery({ queryKey: qk.profile, queryFn: getProfile })
  const state = dehydrate(queryClient)

  return (
    <HydrationBoundary state={state}>
      <RouteAppShell>{children}</RouteAppShell>
    </HydrationBoundary>
  )
}
