import { PrefetchBoundary } from '@/components/jee/prefetch-boundary'
import { SheetsView } from '@/components/jee/views/sheets'
import { qk } from '@/lib/api-client'
import { getSheets } from '@/lib/server-data'

export const metadata = {
  title: 'Sheets — ApexJEE',
  description: 'Formula sheets, booklets and PDF resources.',
}

export default function SheetsPage() {
  return (
    <PrefetchBoundary tasks={[{ key: qk.sheets, fetch: getSheets }]}>
      <SheetsView />
    </PrefetchBoundary>
  )
}
