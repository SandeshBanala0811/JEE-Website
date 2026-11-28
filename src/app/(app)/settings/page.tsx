import { PrefetchBoundary } from '@/components/jee/prefetch-boundary'
import { SettingsView } from '@/components/jee/views/settings'
import { qk } from '@/lib/api-client'
import {
  getMockTests,
  getPractice,
  getMistakes,
  getGoals,
  getRevision,
  getFormulas,
} from '@/lib/server-data'

export const metadata = {
  title: 'Settings — ApexJEE',
  description: 'Profile, exam targets, backups and account preferences.',
}

export default function SettingsPage() {
  return (
    <PrefetchBoundary
      tasks={[
        { key: qk.mockTests, fetch: getMockTests },
        { key: qk.practice, fetch: getPractice },
        { key: qk.mistakes, fetch: getMistakes },
        { key: qk.goals, fetch: getGoals },
        { key: qk.revision, fetch: getRevision },
        { key: qk.formulas, fetch: getFormulas },
      ]}
    >
      <SettingsView />
    </PrefetchBoundary>
  )
}
