'use client'

import { useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useProfile, useUpdateProfile, useMockTests, usePractice, useMistakes, useGoals, useRevision, useFormulas } from '@/hooks/use-data'
import { PageHeader, SectionCard, StatCard } from '@/components/jee/primitives'
import type { Profile } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { User, Download, Database, FileJson, FileSpreadsheet, LogOut, ShieldCheck, CalendarDays } from 'lucide-react'

export function SettingsView() {
  const { data: session } = useSession()
  const { data: profile, isLoading } = useProfile()

  const { data: tests = [] } = useMockTests()
  const { data: practice = [] } = usePractice()
  const { data: mistakes = [] } = useMistakes()
  const { data: goals = [] } = useGoals()
  const { data: revData } = useRevision()
  const { data: formulaData } = useFormulas()

  const download = (url: string, label: string) => {
    const a = document.createElement('a')
    a.href = url
    a.download = ''
    document.body.appendChild(a)
    a.click()
    a.remove()
    toast.success(`${label} started`)
  }

  const csvEntity = (entity: string) => download(`/api/export?format=csv&entity=${entity}`, 'CSV export')

  return (
    <div className="space-y-5">
      <PageHeader title="Settings & Data" subtitle="Profile, exam targets, backups and account." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Mock tests" value={tests.length} icon={Database} iconClass="text-sky-500 border-sky-500/25 bg-sky-500/10" />
        <StatCard label="Practice sessions" value={practice.length} icon={Database} iconClass="text-emerald-500 border-emerald-500/25 bg-emerald-500/10" />
        <StatCard label="Mistakes logged" value={mistakes.length} icon={Database} iconClass="text-rose-500 border-rose-500/25 bg-rose-500/10" />
        <StatCard label="Revision chapters" value={revData?.chapters.length ?? 0} icon={Database} iconClass="text-violet-500 border-violet-500/25 bg-violet-500/10" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Profile */}
        <SectionCard title="Profile & exam targets" subtitle="Countdowns across the app use these dates">
          {isLoading || !profile ? (
            <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-9 animate-pulse rounded bg-muted" />)}</div>
          ) : (
            <ProfileForm key={profile.updatedAt ?? profile.id} profile={profile} />
          )}
        </SectionCard>

        {/* Data & backup */}
        <SectionCard title="Data export & backup" subtitle="Your data is yours — take it anywhere">
          <div className="space-y-4">
            <div className="rounded-lg border bg-secondary/30 p-3">
              <div className="flex items-center gap-2">
                <FileJson className="size-4 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">Full JSON backup</p>
                  <p className="text-xs text-muted-foreground">Every mock, practice entry, mistake, goal and revision record in one file.</p>
                </div>
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => download('/api/export?format=json', 'JSON backup')}>
                  <Download className="size-3.5" /> Export
                </Button>
              </div>
            </div>

            <div className="rounded-lg border bg-secondary/30 p-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="size-4 text-amber-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">CSV exports</p>
                  <p className="text-xs text-muted-foreground">Spreadsheet-friendly files for focused analysis.</p>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => csvEntity('mock-tests')}>Mock tests</Button>
                <Button variant="outline" size="sm" onClick={() => csvEntity('practice')}>Practice</Button>
                <Button variant="outline" size="sm" onClick={() => csvEntity('mistakes')}>Mistakes</Button>
                <Button variant="outline" size="sm" onClick={() => csvEntity('goals')}>Goals</Button>
                <Button variant="outline" size="sm" onClick={() => csvEntity('revision')}>Revision</Button>
              </div>
            </div>

            <div className="rounded-lg border border-dashed p-3">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Persistence guarantee</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    All records live in a database against your account — refreshing, logging out or switching devices never loses data.
                    {formulaData ? ` The ${formulaData.formulas.length}-formula library is shared and curated for you.` : ''}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Account */}
      <SectionCard title="Account" subtitle="Signed-in session details">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium">{session?.user?.name}</p>
            <p className="text-xs text-muted-foreground">{session?.user?.username ? `@${session.user.username}` : ''}</p>
          </div>
          <Button
            variant="destructive"
            size="sm"
            className="gap-1.5"
            onClick={() => {
              void signOut({ callbackUrl: '/' })
            }}
          >
            <LogOut className="size-3.5" /> Sign out
          </Button>
        </div>
      </SectionCard>
    </div>
  )
}

function ProfileForm({ profile }: { profile: Profile }) {
  const updateProfile = useUpdateProfile()
  const [name, setName] = useState(profile.name)
  const [examTarget, setExamTarget] = useState<'MAIN' | 'ADVANCED' | 'BOTH'>(profile.examTarget as 'MAIN' | 'ADVANCED' | 'BOTH')
  const [dateMain, setDateMain] = useState(profile.examDateMain ? profile.examDateMain.slice(0, 10) : '')
  const [dateAdvanced, setDateAdvanced] = useState(profile.examDateAdvanced ? profile.examDateAdvanced.slice(0, 10) : '')

  const save = () => {
    updateProfile.mutate({
      name: name.trim(),
      examTarget,
      examDateMain: dateMain || null,
      examDateAdvanced: dateAdvanced || null,
    })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="st-name">Display name</Label>
        <Input id="st-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
      </div>
      <div className="space-y-1.5">
        <Label>Primary exam</Label>
        <Select value={examTarget} onValueChange={(v) => setExamTarget(v as 'MAIN' | 'ADVANCED' | 'BOTH')}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="MAIN">JEE Main only</SelectItem>
            <SelectItem value="ADVANCED">JEE Advanced only</SelectItem>
            <SelectItem value="BOTH">Both Main &amp; Advanced</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="st-main" className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5 text-emerald-500" /> JEE Main date
          </Label>
          <Input id="st-main" type="date" value={dateMain} onChange={(e) => setDateMain(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="st-adv" className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5 text-violet-500" /> JEE Advanced date
          </Label>
          <Input id="st-adv" type="date" value={dateAdvanced} onChange={(e) => setDateAdvanced(e.target.value)} />
        </div>
      </div>
      <Button onClick={save} disabled={updateProfile.isPending} className="gap-1.5">
        <User className="size-4" /> Save profile
      </Button>
    </div>
  )
}
