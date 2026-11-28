import type { Metadata } from 'next'
import { SheetsView } from '@/components/jee/views/sheets'

export const metadata: Metadata = {
  title: 'Sheets — ApexJEE',
  description: 'Formula sheets, booklets and PDF resources.',
}

export default function SheetsPage() {
  return <SheetsView />
}
