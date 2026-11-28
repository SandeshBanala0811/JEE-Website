import type { Metadata } from 'next'
import { AnalyticsView } from '@/components/jee/views/analytics'

export const metadata: Metadata = {
  title: 'Performance Analytics — ApexJEE',
  description: 'Deep-dive into every mock and subject.',
}

export default function AnalyticsPage() {
  return <AnalyticsView />
}
