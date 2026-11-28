import type { Metadata } from 'next'
import { SettingsView } from '@/components/jee/views/settings'

export const metadata: Metadata = {
  title: 'Settings — ApexJEE',
  description: 'Profile, exam targets, backups and account preferences.',
}

export default function SettingsPage() {
  return <SettingsView />
}
