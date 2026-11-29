'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useGoals, useCreateGoal, useUpdateGoal, useDeleteGoal, useProfile } from '@/hooks/use-data'
import { computeGoalStats, daysUntil } from '@/lib/analytics'
import { PageHeader, SectionCard, EmptyState, StatCard, ProgressBar, ConfirmDialog, fmtDate } from '@/components/jee/primitives'
import { GOAL_CATEGORIES, GOAL_CATEGORY_LABELS } from '@/lib/chapters'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/lib/store'
import { toast } from 'sonner'
import { Plus, Target, CalendarClock, Trophy, Minus, CheckCircle2, Trash2, Sparkles } from 'lucide-react'
import type { Goal } from '@/lib/types'

interface GForm {
  title: string
  category: Goal['category']
  targetValue: string
  unit: string
  deadline: string
}

const emptyForm = (): GForm => ({ title: '', category: 'WEEKLY', targetValue: '', unit: '', deadline: '' })

const CATEGORY_STYLES: Record<string, string> = {
  DAILY: 'border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400',
  WEEKLY: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  CHAPTER: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  MOCK: 'border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-400',
  REVISION: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
  OTHER: 'border-slate-400/30 bg-slate-400/10 text-slate-600 dark:text-slate-300',
}

export function GoalsView() {
  const { data: goals = [], isLoading } = useGoals()
  const { data: profile } = useProfile()
  const create = useCreateGoal()
  const update = useUpdateGoal()
  const del = useDeleteGoal()

  const [dialogOpen, setDialogOpen] = useState<boolean>(() => {
    // catch dialog requests fired by the command palette just before this view mounted
    const r = useUiStore.getState().dialogRequest
    return r?.view === 'goals' && r.action === 'add-goal' && Date.now() - r.ts < 4000
  })
  const [editing, setEditing] = useState<Goal | null>(null)
  const [form, setForm] = useState<GForm>(emptyForm())
  const [toDelete, setToDelete] = useState<Goal | null>(null)


  const stats = useMemo(() => computeGoalStats(goals), [goals])

  const openAdd = () => {
    setEditing(null)
    setForm(emptyForm())
    setDialogOpen(true)
  }

  // Open the add-dialog when the command palette (or another view) requests it.
  // Zustand is an external store, so we subscribe imperatively and open in the callback.
  // React to dialog requests fired while this view is already mounted
  const handledTs = useRef(useUiStore.getState().dialogRequest?.ts ?? 0)
  useEffect(() => {
    const unsub = useUiStore.subscribe((state) => {
      const req = state.dialogRequest
      if (req && req.ts > handledTs.current && req.view === 'goals' && req.action === 'add-goal') {
        handledTs.current = req.ts
        openAdd()
      }
    })
    return unsub
  }, [])
  const openEdit = (g: Goal) => {
    setEditing(g)
    setForm({
      title: g.title,
      category: g.category,
      targetValue: g.targetValue ? String(g.targetValue) : '',
      unit: g.unit ?? '',
      deadline: g.deadline ? g.deadline.slice(0, 10) : '',
    })
    setDialogOpen(true)
  }
  const set = <K extends keyof GForm>(k: K, v: GForm[K]) => setForm((f) => ({ ...f, [k]: v }))

  const submit = () => {
    if (!form.title.trim()) return toast.error('Please give the goal a title.')
    const payload = {
      title: form.title.trim(),
      category: form.category,
      targetValue: form.targetValue ? Number(form.targetValue) : null,
      unit: form.unit.trim(),
      deadline: form.deadline || null,
    }
    if (editing) update.mutate({ id: editing.id, ...payload }, { onSuccess: () => setDialogOpen(false) })
    else create.mutate(payload, { onSuccess: () => setDialogOpen(false) })
  }

  const bump = (g: Goal, delta: number) => {
    const next = Math.max(0, g.currentValue + delta)
    update.mutate({ id: g.id, currentValue: next })
  }

  const mainDays = daysUntil(profile?.examDateMain)
  const advDays = daysUntil(profile?.examDateAdvanced)

  const grouped = useMemo(() => {
    const active = stats.active
    return GOAL_CATEGORIES.map((cat) => ({ cat, items: active.filter((g) => g.category === cat) })).filter((x) => x.items.length > 0)
  }, [stats])

  return (
    <div className="space-y-5">
      <PageHeader
        title="Goals & Planning"
        subtitle="Daily targets, weekly sprints and revision cycles — practical, not bureaucratic."
        actions={
          <Button onClick={openAdd} className="gap-1.5">
            <Plus className="size-4" /> New goal
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Active goals" value={stats.active.length} icon={Target} iconClass="text-sky-500 border-sky-500/25 bg-sky-500/10" sub="in progress right now" />
        <StatCard label="Completed" value={stats.completed.length} icon={Trophy} iconClass="text-amber-500 border-amber-500/25 bg-amber-500/10" sub={`${stats.completion}% completion rate`} />
        <StatCard
          label="JEE Main countdown"
          value={mainDays !== null && mainDays >= 0 ? mainDays : '—'}
          suffix={mainDays !== null && mainDays >= 0 ? 'days' : ''}
          icon={CalendarClock}
          iconClass="text-emerald-500 border-emerald-500/25 bg-emerald-500/10"
          sub={profile?.examDateMain ? fmtDate(profile.examDateMain) : 'set in Settings'}
        />
        <StatCard
          label="JEE Advanced countdown"
          value={advDays !== null && advDays >= 0 ? advDays : '—'}
          suffix={advDays !== null && advDays >= 0 ? 'days' : ''}
          icon={CalendarClock}
          iconClass="text-violet-500 border-violet-500/25 bg-violet-500/10"
          sub={profile?.examDateAdvanced ? fmtDate(profile.examDateAdvanced) : 'set in Settings'}
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl border bg-card" />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No goals yet"
          description="Start simple: one daily target, one weekly goal. Small, tracked commitments beat elaborate plans."
          action={
            <Button onClick={openAdd} className="gap-1.5">
              <Plus className="size-4" /> Create your first goal
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {grouped.map(({ cat, items }) => (
            <SectionCard key={cat} title={GOAL_CATEGORY_LABELS[cat]} subtitle={`${items.length} active`}>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {items.map((g) => {
                  const pct = stats.progressOf(g)
                  const overdue = g.deadline && new Date(g.deadline).getTime() < Date.now()
                  return (
                    <div key={g.id} className="group rounded-xl border bg-secondary/30 p-4 transition-colors hover:border-primary/30">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-snug">{g.title}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                            {g.targetValue ? (
                              <span className="tabular">
                                {g.currentValue}/{g.targetValue} {g.unit ?? ''}
                              </span>
                            ) : (
                              <span className="tabular">{g.currentValue} {g.unit ?? ''}</span>
                            )}
                            {g.deadline ? (
                              <span className={cn('flex items-center gap-1', overdue ? 'font-medium text-rose-500' : '')}>
                                <CalendarClock className="size-3" />
                                {fmtDate(g.deadline)}
                                {overdue ? ' · overdue' : ''}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {g.targetValue ? (
                            <>
                              <Button variant="outline" size="icon" className="size-7" onClick={() => bump(g, -1)} aria-label="Decrease progress">
                                <Minus className="size-3" />
                              </Button>
                              <Button variant="outline" size="icon" className="size-7" onClick={() => bump(g, 1)} aria-label="Increase progress">
                                <Plus className="size-3" />
                              </Button>
                            </>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-destructive"
                            onClick={() => setToDelete(g)}
                            aria-label="Delete goal"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                      {g.targetValue ? (
                        <div className="mt-3">
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>{pct}% complete</span>
                            {pct >= 100 ? <span className="font-medium text-emerald-500">Done — well played!</span> : null}
                          </div>
                          <ProgressBar value={pct} className="mt-1" height="h-1.5" barClass={pct >= 100 ? 'bg-emerald-500' : undefined} />
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-3 h-7 gap-1 text-xs"
                          onClick={() => update.mutate({ id: g.id, currentValue: g.currentValue + 1 })}
                        >
                          <Sparkles className="size-3" /> Mark a step done
                        </Button>
                      )}
                    </div>
                  )
                })}
              </div>
            </SectionCard>
          ))}

          {stats.completed.length > 0 && (
            <SectionCard title="Completed" subtitle={`${stats.completed.length} goals crushed`}>
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {stats.completed.map((g) => (
                  <div key={g.id} className="flex items-center gap-2.5 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.05] px-3 py-2.5">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{g.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {g.completedAt ? `completed ${fmtDate(g.completedAt)}` : 'completed'} · {GOAL_CATEGORY_LABELS[g.category]}
                      </p>
                    </div>
                    <Button variant="ghost" size="icon" className="size-7 text-muted-foreground hover:text-destructive" onClick={() => setToDelete(g)} aria-label="Delete goal">
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}
        </div>
      )}

      {/* Dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(v) => {
          setDialogOpen(v)
          if (!v) useUiStore.getState().clearDialogRequest()
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit goal' : 'Create a goal'}</DialogTitle>
            <DialogDescription>Keep it measurable — a number and a deadline make goals real.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="g-title">Goal</Label>
              <Input id="g-title" placeholder="e.g. Solve 30 questions daily" value={form.title} onChange={(e) => set('title', e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => set('category', v as Goal['category'])}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GOAL_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>{GOAL_CATEGORY_LABELS[c]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="g-deadline">Deadline (optional)</Label>
                <Input id="g-deadline" type="date" value={form.deadline} onChange={(e) => set('deadline', e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="g-target">Target value (optional)</Label>
                <Input id="g-target" type="number" min={1} placeholder="e.g. 30" value={form.targetValue} onChange={(e) => set('targetValue', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="g-unit">Unit</Label>
                <Input id="g-unit" placeholder="e.g. questions" value={form.unit} onChange={(e) => set('unit', e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 pt-1">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={create.isPending || update.isPending}>
              {editing ? 'Save changes' : 'Create goal'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(v) => !v && setToDelete(null)}
        title="Delete this goal?"
        description={`"${toDelete?.title}" will be permanently removed.`}
        confirmLabel="Delete goal"
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
      />
    </div>
  )
}
