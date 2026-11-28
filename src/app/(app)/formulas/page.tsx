import type { Metadata } from 'next'
import { FormulaHubView } from '@/components/jee/views/formulas'

export const metadata: Metadata = {
  title: 'Formula Hub — ApexJEE',
  description: 'Search, bookmark and revise every formula.',
}

export default function FormulasPage() {
  return <FormulaHubView />
}
