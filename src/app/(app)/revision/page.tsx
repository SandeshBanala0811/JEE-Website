import { PrefetchBoundary } from '@/components/jee/prefetch-boundary'
import { RevisionView } from '@/components/jee/views/revision'
import { qk } from '@/lib/api-client'
import { getRevision } from '@/lib/server-data'

export const metadata = {
  title: 'Revision Tracker — ApexJEE',
  description: 'Chapter and formula revision cycles.',
}

export default function RevisionPage() {
  return (
    <PrefetchBoundary tasks={[{ key: qk.revision, fetch: getRevision }]}>
      <RevisionView />
    </PrefetchBoundary>
  )
}
