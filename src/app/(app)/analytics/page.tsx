import { PrefetchBoundary } from '@/components/jee/prefetch-boundary'
import { AnalyticsView } from '@/components/jee/views/analytics'
import { qk } from '@/lib/api-client'
import { getMockTests, getPractice, getMistakes } from '@/lib/server-data'

export const metadata = {
  title: 'Performance Analytics — ApexJEE',
  description: 'Deep-dive into every mock and subject.',
}

export default function AnalyticsPage() {
  return (
    <PrefetchBoundary
      tasks={[
        { key: qk.mockTests, fetch: getMockTests },
        { key: qk.practice, fetch: getPractice },
        { key: qk.mistakes, fetch: getMistakes },
      ]}
    >
      <AnalyticsView />
    </PrefetchBoundary>
  )
}
