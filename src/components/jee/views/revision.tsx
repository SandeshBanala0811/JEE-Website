'use client'

import { useMemo, useState } from 'react'
import { useRevision, useUpdateRevisionChapter } from '@/hooks/use-data'
import { computeRevisionStats } from '@/lib/analytics'
import { PageHeader, SectionCard, ProgressBar, StatCard, EmptyState } from '@/components/jee/primitives'
import { SUBJECT_META, SUBJECTS, CHAPTERS, REVISION_EXCLUDED } from '@/lib/chapters'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { RefreshCcw, CalendarClock, CheckCircle2, Circle, CircleDot, History, Flame, BookMarked } from 'lucide-react'
import type { RevisionChapter, RevisionLog } from '@/lib/types'
import type { Subject } from '@/lib/chapters'

const STATUS_META: Record<string, { label: string; class: string; icon: React.ComponentType<{ className?: string }> }> = {
  NOT_STARTED: { label: 'Not started', class: 'text-muted-foreground', icon: Circle },
  IN_PROGRESS: { label: 'In progress', class: 'text-amber-500', icon: CircleDot },
  COMPLETED: { label: 'Completed', class: 'text-emerald-500', icon: CheckCircle2 },
}

export function RevisionView() {
  const { data, isLoading } = useRevision()
  const update = useUpdateRevisionChapter()

  const [subject, setSubject] = useState<Subject>('PHYSICS')
  const [targetDialog, setTargetDialog] = useState<RevisionChapter | null>(null)
  const [targetDate, setTargetDate] = useState('')

  const chapters = data?.chapters ?? []
  const logs = data?.logs ?? []
  const stats = useMemo(() => computeRevisionStats(chapters), [chapters])

  const subjectChapters = useMemo(() => {
    const list = CHAPTERS[subject].filter((c) => !REVISION_EXCLUDED.has(c))
    return list
      .map((chapter) => chapters.find((c) => c.subject === subject && c.chapter === chapter))
      .filter((c): c is RevisionChapter => Boolean(c))
      .sort((a, b) => statusRank(b) - statusRank(a))
  }, [chapters, subject])

  const isDue = (c: RevisionChapter) => {
    if (c.status === 'COMPLETED') return false
    if (c.targetDate && new Date(c.targetDate).getTime() < Date.now()) return true
    if (c.status === 'IN_PROGRESS' && c.lastRevisedAt && Date.now() - new Date(c.lastRevisedAt).getTime() > 12 * 86400000) return true
    return false
  }

  const setStatus = (c: RevisionChapter, status: string) => {
    update.mutate({ id: c.id, status })
  }

  const openTarget = (c: RevisionChapter) => {
    setTargetDialog(c)
    setTargetDate(c.targetDate ? c.targetDate.slice(0, 10) : '')
  }

  const saveTarget = () => {
    if (!targetDialog) return
    update.mutate(
      { id: targetDialog.id, targetDate: targetDate || null },
      {
        onSuccess: () => {
          setTargetDialog(null)
          toast.success(targetDate ? 'Revision target set' : 'Target cleared')
        },
      }
    )
  }

  const rev = stats.bySubject.find((s) => s.subject === subject)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Revision Tracker"
        subtitle="Track chapter cycles, formula sheets and due dates — every completion is logged automatically."
        actions={
          <Select value={subject} onValueChange={(v) => setSubject(v as Subject)}>
            <SelectTrigger className="w-[150px]" aria-label="Subject">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SUBJECTS.map((s) => (
                <SelectItem key={s} value={s}>
                  {SUBJECT_META[s].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Overall completion" value={`${stats.percent}%`} icon={RefreshCcw} iconClass="text-emerald-500 border-emerald-500/25 bg-emerald-500/10" sub={`${stats.completed} of ${stats.total} chapters completed`} />
        <StatCard label="Chapters due" value={stats.dueChapters.length} icon={Flame} iconClass="text-rose-500 border-rose-500/25 bg-rose-500/10" sub="Overdue targets or stale chapters" />
        <StatCard label="Total revisions" value={stats.totalRevisions} icon={History} iconClass="text-violet-500 border-violet-500/25 bg-violet-500/10" sub="Across all chapters" />
        <StatCard
          label="Formula sheets revised"
          value={stats.bySubject.reduce((a, s) => a + s.formulasRevised, 0)}
          icon={BookMarked}
          iconClass="text-amber-500 border-amber-500/25 bg-amber-500/10"
          sub="Formula-only revision done"
        />
      </div>

      {/* Due banner */}
      {stats.dueChapters.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-4">
          <div className="flex items-center gap-2">
            <Flame className="size-4 text-amber-500" />
            <p className="text-sm font-semibold">Due for revision ({stats.dueChapters.length})</p>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {stats.dueChapters.slice(0, 10).map((c) => (
              <span key={c.id} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', SUBJECT_META[c.subject].border, SUBJECT_META[c.subject].bg, SUBJECT_META[c.subject].text)}>
                {c.chapter}
              </span>
            ))}
            {stats.dueChapters.length > 10 && <span className="text-xs text-muted-foreground">+{stats.dueChapters.length - 10} more</span>}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
        {/* Chapter table */}
        <SectionCard
          title={`${SUBJECT_META[subject].label} — ${rev?.total ?? 0} chapters`}
          subtitle={rev ? `${rev.completed} completed · ${rev.inProgress} in progress · ${rev.notStarted} not started` : undefined}
          actions={<ProgressBar value={rev?.percent ?? 0} barClass={SUBJECT_META[subject].solid} className="w-28" />}
          contentClass="p-0"
        >
          {isLoading ? (
            <div className="space-y-2 p-4">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-11 animate-pulse rounded bg-muted" />
              ))}
            </div>
          ) : subjectChapters.length === 0 ? (
            <EmptyState icon={RefreshCcw} title="No chapters yet" description="Revision chapters appear here automatically." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-2.5 font-medium">Chapter</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-2 py-2.5 font-medium">Cycles</th>
                    <th className="hidden px-3 py-2.5 font-medium md:table-cell">Last revised</th>
                    <th className="hidden px-3 py-2.5 font-medium lg:table-cell">Target</th>
                    <th className="px-3 py-2.5 text-center font-medium">Formulas</th>
                  </tr>
                </thead>
                <tbody>
                  {subjectChapters.map((c) => {
                    const due = isDue(c)
                    const meta = STATUS_META[c.status]
                    return (
                      <tr key={c.id} className={cn('border-b last:border-0 transition-colors hover:bg-accent/40', due && 'bg-amber-500/[0.05]')}>
                        <td className="max-w-[220px] px-4 py-2">
                          <span className="block truncate font-medium">{c.chapter}</span>
                          {c.notes ? <span className="block truncate text-[11px] text-muted-foreground">{c.notes}</span> : null}
                        </td>
                        <td className="px-3 py-2">
                          <Select value={c.status} onValueChange={(v) => setStatus(c, v)}>
                            <SelectTrigger className={cn('h-7 w-[132px] gap-1.5 border-none bg-transparent px-2 text-xs shadow-none hover:bg-accent', meta.class)}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'] as const).map((s) => (
                                <SelectItem key={s} value={s}>
                                  {STATUS_META[s].label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex items-center gap-1">
                            {[1, 2, 3].map((n) => (
                              <span
                                key={n}
                                className={cn(
                                  'size-2.5 rounded-full border',
                                  c.revisionCount >= n ? 'border-primary bg-primary' : 'border-muted-foreground/30 bg-transparent'
                                )}
                              />
                            ))}
                            <span className="tabular ml-1 text-xs text-muted-foreground">{c.revisionCount > 3 ? `${c.revisionCount}` : ''}</span>
                          </div>
                        </td>
                        <td className="hidden whitespace-nowrap px-3 py-2 text-xs text-muted-foreground md:table-cell">
                          {c.lastRevisedAt ? new Date(c.lastRevisedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'}
                        </td>
                        <td className="hidden px-3 py-2 lg:table-cell">
                          <button
                            onClick={() => openTarget(c)}
                            className={cn(
                              'flex items-center gap-1 rounded-md border px-2 py-1 text-xs transition-colors hover:bg-accent',
                              due ? 'border-amber-500/40 text-amber-600 dark:text-amber-400' : c.targetDate ? 'text-foreground' : 'border-dashed text-muted-foreground'
                            )}
                          >
                            <CalendarClock className="size-3" />
                            {c.targetDate ? new Date(c.targetDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Set'}
                            {due ? ' · due' : ''}
                          </button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                onClick={() => update.mutate({ id: c.id, formulaRevised: !c.formulaRevised })}
                                className={cn(
                                  'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors',
                                  c.formulaRevised ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground hover:bg-accent'
                                )}
                              >
                                <BookMarked className="size-3" />
                                {c.formulaRevised ? 'Done' : 'Pending'}
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>Formula sheet revision</TooltipContent>
                          </Tooltip>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        {/* History */}
        <SectionCard title="Revision history" subtitle="Chronological log of every revision action" contentClass="p-0">
          {logs.length === 0 ? (
            <div className="p-5 text-center text-sm text-muted-foreground">No revision activity yet.</div>
          ) : (
            <div className="max-h-[560px] overflow-y-auto p-3">
              <ol className="relative space-y-0 border-l pl-4">
                {logs.slice(0, 40).map((log: RevisionLog) => {
                  const meta = SUBJECT_META[log.subject]
                  const detail =
                    log.kind === 'CHAPTER'
                      ? 'Full chapter revision'
                      : log.kind === 'FORMULA'
                        ? 'Formula sheet revision'
                        : log.detail ?? 'Target set'
                  return (
                    <li key={log.id} className="relative py-2">
                      <span className={cn('absolute -left-[21px] top-3.5 size-2 rounded-full', meta?.solid ?? 'bg-primary')} />
                      <p className="text-[13px] font-medium">{log.chapter}</p>
                      <p className="text-[11px] text-muted-foreground">
                        <span className={meta?.text}>{meta?.label ?? log.subject}</span> · {detail} ·{' '}
                        {new Date(log.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </p>
                    </li>
                  )
                })}
              </ol>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Target dialog */}
      <Dialog open={!!targetDialog} onOpenChange={(v) => !v && setTargetDialog(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Set revision target</DialogTitle>
            <DialogDescription>{targetDialog?.chapter}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="rev-target">Target date</Label>
            <Input id="rev-target" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} min={new Date().toISOString().slice(0, 10)} />
            <p className="text-xs text-muted-foreground">Chapters past their target date are flagged as due.</p>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setTargetDate('')
                if (targetDialog) update.mutate({ id: targetDialog.id, targetDate: null }, { onSuccess: () => setTargetDialog(null) })
              }}
            >
              Clear
            </Button>
            <Button onClick={saveTarget} disabled={!targetDate}>
              Save target
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function statusRank(c: RevisionChapter) {
  if (c.status === 'IN_PROGRESS') return 2
  if (c.status === 'NOT_STARTED') return 1
  return 0
}
