import type { Metadata } from 'next'
import { PYQsView } from '@/components/jee/views/pyqs'

// Routing-only wrapper: the PYQ view, its APIs and its data are untouched.
// This page exists solely so PYQs stays reachable after the hash router
// was retired in favour of real routes.
export const metadata: Metadata = {
  title: 'PYQs — ApexJEE',
  description: 'Previous year question papers — open or download anytime.',
}

export default function PyqsPage() {
  return <PYQsView />
}
