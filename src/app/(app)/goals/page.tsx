import { PrefetchBoundary } from '@/components/jee/prefetch-boundary'
import { GoalsView } from '@/components/jee/views/goals'
import { qk } from '@/lib/api-client'
import { getGoals } from '@/lib/server-data'

export const metadata = {
  title: 'Goals & Planning — ApexJEE',
  description: 'Targets that keep you honest.',
}

export default function GoalsPage() {
  return (
    <PrefetchBoundary tasks={[{ key: qk.goals, fetch: getGoals }]}>
      <GoalsView />
    </PrefetchBoundary>
  )
}
