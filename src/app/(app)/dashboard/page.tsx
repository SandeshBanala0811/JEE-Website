'use client'

import { useRouter } from 'next/navigation'
import { DashboardView } from '@/components/jee/views/dashboard'

export default function DashboardPage() {
  const router = useRouter()
  return <DashboardView onNavigate={(v) => router.push(`/${v}`)} />
}
