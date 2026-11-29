import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query'

/**
 * Phase 3 server-side prefetch boundary.
 *
 * Server pages hand it a list of { key, fetch } tasks; it runs them against
 * Prisma (src/lib/server-data) at request time and hydrates the client-side
 * TanStack Query cache with the results, so views paint with real data and
 * never flash a loading spinner. The `fetch` functions are only ever invoked
 * on the server; after hydration the client keeps revalidating through the
 * normal /api fetchers.
 */
export type PrefetchTask = {
  key: readonly unknown[]
  fetch: () => Promise<unknown>
}

export async function PrefetchBoundary({
  tasks,
  children,
}: {
  tasks: PrefetchTask[]
  children: React.ReactNode
}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })
  await Promise.all(tasks.map((t) => queryClient.prefetchQuery({ queryKey: t.key, queryFn: t.fetch })))
  return <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>
}
