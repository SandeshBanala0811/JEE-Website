import type { Metadata } from 'next'
import { MistakesView } from '@/components/jee/views/mistakes'

export const metadata: Metadata = {
  title: 'Mistake Book — ApexJEE',
  description: 'Every slip-up, analysed and resolved.',
}

export default function MistakesPage() {
  return <MistakesView />
}
