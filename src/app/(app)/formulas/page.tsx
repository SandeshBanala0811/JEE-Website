import { PrefetchBoundary } from '@/components/jee/prefetch-boundary'
import { FormulaHubView } from '@/components/jee/views/formulas'
import { qk } from '@/lib/api-client'
import { getFormulas, getCollections } from '@/lib/server-data'

export const metadata = {
  title: 'Formula Hub — ApexJEE',
  description: 'Search, bookmark and revise every formula.',
}

export default function FormulasPage() {
  return (
    <PrefetchBoundary
      tasks={[
        { key: qk.formulas, fetch: getFormulas },
        { key: qk.collections, fetch: getCollections },
      ]}
    >
      <FormulaHubView />
    </PrefetchBoundary>
  )
}
