import type { Metadata } from 'next'
import { RevisionView } from '@/components/jee/views/revision'

export const metadata: Metadata = {
  title: 'Revision Tracker — ApexJEE',
  description: 'Chapter and formula revision cycles.',
}

export default function RevisionPage() {
  return <RevisionView />
}
