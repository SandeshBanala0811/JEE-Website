import type { Metadata } from 'next'
import { GoalsView } from '@/components/jee/views/goals'

export const metadata: Metadata = {
  title: 'Goals & Planning — ApexJEE',
  description: 'Targets that keep you honest.',
}

export default function GoalsPage() {
  return <GoalsView />
}
