import type { Metadata } from 'next'
import { MockTestsView } from '@/components/jee/views/mock-tests'

export const metadata: Metadata = {
  title: 'Mock Test Tracker — ApexJEE',
  description: 'Record and review every attempt.',
}

export default function MockTestsPage() {
  return <MockTestsView />
}
