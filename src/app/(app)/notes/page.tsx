import type { Metadata } from 'next'
import { NotesView } from '@/components/jee/views/notes'

export const metadata: Metadata = {
  title: 'Short Notes — ApexJEE',
  description: 'Quick revision notes — PDFs and written notes.',
}

export default function NotesPage() {
  return <NotesView />
}
