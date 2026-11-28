import { PrefetchBoundary } from '@/components/jee/prefetch-boundary'
import { NotesView } from '@/components/jee/views/notes'
import { qk } from '@/lib/api-client'
import { getSheets } from '@/lib/server-data'

export const metadata = {
  title: 'Short Notes — ApexJEE',
  description: 'Quick revision notes — PDFs and written notes.',
}

export default function NotesPage() {
  return (
    <PrefetchBoundary tasks={[{ key: qk.sheets, fetch: getSheets }]}>
      <NotesView />
    </PrefetchBoundary>
  )
}
