import { PrefetchBoundary } from '@/components/jee/prefetch-boundary'
import { MistakesView } from '@/components/jee/views/mistakes'
import { qk } from '@/lib/api-client'
import { getMistakes } from '@/lib/server-data'

export const metadata = {
  title: 'Mistake Book — ApexJEE',
  description: 'Every slip-up, analysed and resolved.',
}

export default function MistakesPage() {
  return (
    <PrefetchBoundary tasks={[{ key: qk.mistakes, fetch: getMistakes }]}>
      <MistakesView />
    </PrefetchBoundary>
  )
}
