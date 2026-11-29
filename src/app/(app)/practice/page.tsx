import { PrefetchBoundary } from '@/components/jee/prefetch-boundary'
import { PracticeView } from '@/components/jee/views/practice'
import { qk } from '@/lib/api-client'
import { getPractice } from '@/lib/server-data'

export const metadata = {
  title: 'Question Practice — ApexJEE',
  description: 'Log sessions and track chapter-wise progress.',
}

export default function PracticePage() {
  return (
    <PrefetchBoundary tasks={[{ key: qk.practice, fetch: getPractice }]}>
      <PracticeView />
    </PrefetchBoundary>
  )
}
