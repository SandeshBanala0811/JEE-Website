import type { Metadata } from 'next'
import { PracticeView } from '@/components/jee/views/practice'

export const metadata: Metadata = {
  title: 'Question Practice — ApexJEE',
  description: 'Log sessions and track chapter-wise progress.',
}

export default function PracticePage() {
  return <PracticeView />
}
