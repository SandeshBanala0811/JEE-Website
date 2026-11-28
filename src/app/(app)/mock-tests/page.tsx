import { PrefetchBoundary } from '@/components/jee/prefetch-boundary'
import { MockTestsView } from '@/components/jee/views/mock-tests'
import { qk } from '@/lib/api-client'
import { getMockTests } from '@/lib/server-data'

export const metadata = {
  title: 'Mock Test Tracker — ApexJEE',
  description: 'Record and review every attempt.',
}

export default function MockTestsPage() {
  return (
    <PrefetchBoundary tasks={[{ key: qk.mockTests, fetch: getMockTests }]}>
      <MockTestsView />
    </PrefetchBoundary>
  )
}
