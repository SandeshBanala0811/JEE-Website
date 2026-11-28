import { PrefetchBoundary } from '@/components/jee/prefetch-boundary'
import { DashboardClient } from '@/components/jee/views/dashboard-client'
import { qk } from '@/lib/api-client'
import { getMockTests, getRevision, getGoals, getPractice } from '@/lib/server-data'

export default function DashboardPage() {
  return (
    <PrefetchBoundary
      tasks={[
        { key: qk.mockTests, fetch: getMockTests },
        { key: qk.revision, fetch: getRevision },
        { key: qk.goals, fetch: getGoals },
        { key: qk.practice, fetch: getPractice },
      ]}
    >
      <DashboardClient />
    </PrefetchBoundary>
  )
}
