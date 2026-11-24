'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useMistakes, useCreateMistake, useUpdateMistake, useDeleteMistake } from '@/hooks/use-data'
import { computeMistakeStats } from '@/lib/analytics'
import { PageHeader, SectionCard, EmptyState, StatCard, RowActions, ConfirmDialog, SubjectBadge, fmtDate } from '@/components/jee/primitives'
import { SUBJECTS, CHAPTERS, MISTAKE_TYPES, MISTAKE_TYPE_LABELS, SUBJECT_META, type Subject } from '@/lib/chapters'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/lib/store'
import { toast } from 'sonner'
import { Plus, BookX, Search, CheckCircle2, CircleDot, Lightbulb, ArrowRightCircle } from 'lucide-react'
import type { Mistake } from '@/lib/types'

interface MForm {
  date: string
  subject: Subject
  chapter: string
  questionRef: string
  type: Mistake['type']
  description: string
  solution: string
  source: 'MOCK' | 'PRACTICE' | 'NONE'
}

const TYPE_STYLES: Record<string, string> = {
  CONCEPTUAL: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
  CALCULATION: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  SILLY: 'border-slate-400/30 bg-slate-400/10 text-slate-600 dark:text-slate-300',
  TIME: 'border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-400',
}

const emptyForm = (): MForm => ({
  date: new Date().toISOString().slice(0, 10),
  subject: 'PHYSICS',
  chapter: '',
  questionRef: '',
  type: 'CONCEPTUAL',
  description: '',
  solution: '',
  source: 'MOCK',
})

export function MistakesView() {
  const { data: mistakes = [], isLoading } = useMistakes()
  const create = useCreateMistake()
  const update = useUpdateMistake()
  const del = useDeleteMistake()

  const [dialogOpen, setDialogOpen] = useState<boolean>(() => {
    // catch dialog requests fired by the command palette just before this view mounted
    const r = useUiStore.getState().dialogRequest
    return r?.view === 'mistakes' && r.action === 'add-mistake' && Date.now() - r.ts < 4000
  })
  const [editing, setEditing] = useState<Mistake | null>(null)
  const [form, setForm] = useState<MForm>(emptyForm())
  const [toDelete, setToDelete] = useState<Mistake | null>(null)

  const [fSubject, setFSubject] = useState<'ALL' | Subject>('ALL')
  const [fType, setFType] = useState<'ALL' | Mistake['type']>('ALL')
  const [fStatus, setFStatus] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL')
  const [search, setSearch] = useState('')


  const stats = useMemo(() => computeMistakeStats(mistakes), [mistakes])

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
      if (req && req.ts > handledTs.current && req.view === 'mistakes' && req.action === 'add-mistake') {
        handledTs.current = req.ts
        openAdd()
      }
    })
    return unsub
  }, [])
  const openEdit = (m: Mistake) => {
    setEditing(m)
    setForm({
      date: m.date.slice(0, 10),
      subject: m.subject as Subject,
      chapter: m.chapter,
      questionRef: m.questionRef ?? '',
      type: m.type,
      description: m.description,
      solution: m.solution ?? '',
      source: (m.source as MForm['source']) ?? 'MOCK',
    })
    setDialogOpen(true)
  }
  const set = <K extends keyof MForm>(k: K, v: MForm[K]) => setForm((f) => ({ ...f, [k]: v }))

  const submit = () => {
    if (!form.chapter) return toast.error('Please choose a chapter.')
    if (!form.description.trim()) return toast.error('Please describe the mistake.')
    const payload = {
      date: form.date,
      subject: form.subject,
      chapter: form.chapter,
      questionRef: form.questionRef,
      type: form.type,
      description: form.description.trim(),
      solution: form.solution.trim(),
      source: form.source === 'NONE' ? null : form.source,
    }
    if (editing) update.mutate({ id: editing.id, ...payload }, { onSuccess: () => setDialogOpen(false) })
    else create.mutate(payload, { onSuccess: () => setDialogOpen(false) })
  }

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return mistakes.filter((m) => {
      if (fSubject !== 'ALL' && m.subject !== fSubject) return false
      if (fType !== 'ALL' && m.type !== fType) return false
      if (fStatus !== 'ALL' && m.status !== fStatus) return false
      if (!q) return true
      return (
        m.description.toLowerCase().includes(q) ||
        m.solution?.toLowerCase().includes(q) ||
        m.chapter.toLowerCase().includes(q) ||
        m.questionRef?.toLowerCase().includes(q)
      )
    })
  }, [mistakes, fSubject, fType, fStatus, search])

  return (
    <div className="space-y-5">
      <PageHeader
        title="Mistake Book"
        subtitle="Record every slip-up with the correct approach — the highest-ROI habit in JEE prep."
        actions={
          <Button onClick={openAdd} className="gap-1.5">
            <Plus className="size-4" /> Record mistake
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total recorded" value={stats.total} icon={BookX} iconClass="text-rose-500 border-rose-500/25 bg-rose-500/10" sub="across all subjects" />
        <StatCard label="Still open" value={stats.open} icon={CircleDot} iconClass="text-amber-500 border-amber-500/25 bg-amber-500/10" sub="needs another revision pass" />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} iconClass="text-emerald-500 border-emerald-500/25 bg-emerald-500/10" sub={`${stats.resolutionRate}% resolution rate`} />
        <StatCard
          label="Top leak chapter"
          value={stats.byChapter[0]?.chapter ?? '—'}
          icon={Lightbulb}
          iconClass="text-violet-500 border-violet-500/25 bg-violet-500/10"
          sub={stats.byChapter[0] ? `${stats.byChapter[0].count} mistakes` : 'no data yet'}
        />
      </div>

      {/* Filters */}
      <SectionCard contentClass="p-0" title="Mistake log" subtitle={`${visible.length} of ${mistakes.length} entries`} actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" className="h-8 w-36 pl-8 text-xs" />
          </div>
          <Select value={fSubject} onValueChange={(v) => setFSubject(v as 'ALL' | Subject)}>
            <SelectTrigger className="h-8 w-[120px] text-xs" aria-label="Filter subject">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All subjects</SelectItem>
              {SUBJECTS.map((s) => (
                <SelectItem key={s} value={s}>{SUBJECT_META[s].label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={fType} onValueChange={(v) => setFType(v as 'ALL' | Mistake['type'])}>
            <SelectTrigger className="h-8 w-[130px] text-xs" aria-label="Filter type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All types</SelectItem>
              {MISTAKE_TYPES.map((t) => (
                <SelectItem key={t} value={t}>{MISTAKE_TYPE_LABELS[t]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={fStatus} onValueChange={(v) => setFStatus(v as typeof fStatus)}>
            <SelectTrigger className="h-8 w-[110px] text-xs" aria-label="Filter status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All</SelectItem>
              <SelectItem value="OPEN">Open</SelectItem>
              <SelectItem value="RESOLVED">Resolved</SelectItem>
            </SelectContent>
          </Select>
        </div>
      }>
        {isLoading ? (
          <div className="space-y-2 p-4">{[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded bg-muted" />)}</div>
        ) : visible.length === 0 ? (
          <EmptyState
            className="border-0"
            icon={BookX}
            title={mistakes.length ? 'No mistakes match your filters' : 'A clean mistake book!'}
            description={mistakes.length ? 'Try clearing the search or filters.' : 'After your next mock or practice round, record what went wrong and how to fix it.'}
            action={!mistakes.length ? <Button onClick={openAdd} size="sm" className="gap-1.5"><Plus className="size-3.5" /> Record mistake</Button> : undefined}
          />
        ) : (
          <div className="divide-y">
            {visible.map((m) => {
              const srcMeta = SUBJECT_META[m.subject]
              return (
                <div key={m.id} className={cn('px-4 py-4 transition-colors hover:bg-accent/40', m.status === 'RESOLVED' && 'opacity-75')}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <SubjectBadge subject={m.subject} />
                        <span className={cn('rounded-full border px-2 py-0.5 text-[11px] font-medium', TYPE_STYLES[m.type])}>
                          {MISTAKE_TYPE_LABELS[m.type]}
                        </span>
                        <span className="text-[13px] font-medium">{m.chapter}</span>
                        {m.source ? (
                          <span className="rounded-full bg-secondary/80 px-2 py-0.5 text-[10px] text-muted-foreground">
                            {m.source === 'MOCK' ? 'from mock' : 'from practice'}
                          </span>
                        ) : null}
                        <span
                          className={cn(
                            'flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
                            m.status === 'OPEN' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          )}
                        >
                          {m.status === 'OPEN' ? <CircleDot className="size-3" /> : <CheckCircle2 className="size-3" />}
                          {m.status === 'OPEN' ? 'Open' : 'Resolved'}
                        </span>
                      </div>
                      {m.questionRef ? <p className="mt-1.5 text-xs text-muted-foreground">Ref: {m.questionRef}</p> : null}
                      <p className="mt-1.5 text-sm leading-relaxed">{m.description}</p>
                      {m.solution ? (
                        <div className="mt-2 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.05] px-3 py-2">
                          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <ArrowRightCircle className="size-3.5" /> Correct approach
                          </p>
                          <p className="mt-1 text-[13px] leading-relaxed text-foreground/90">{m.solution}</p>
                        </div>
                      ) : null}
                      <p className="mt-2 text-[11px] text-muted-foreground">{fmtDate(m.date)}{m.resolvedAt ? ` · resolved ${fmtDate(m.resolvedAt)}` : ''}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <RowActions onEdit={() => openEdit(m)} onDelete={() => setToDelete(m)} />
                      <Button
                        variant={m.status === 'OPEN' ? 'outline' : 'ghost'}
                        size="sm"
                        className={cn('h-7 gap-1 text-xs', m.status === 'OPEN' && 'border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400')}
                        onClick={() => update.mutate({ id: m.id, status: m.status === 'OPEN' ? 'RESOLVED' : 'OPEN' })}
                      >
                        {m.status === 'OPEN' ? 'Mark resolved' : 'Reopen'}
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </SectionCard>

      {/* Dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(v) => {
          setDialogOpen(v)
          if (!v) useUiStore.getState().clearDialogRequest()
        }}
      >
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit mistake' : 'Record a mistake'}</DialogTitle>
            <DialogDescription>Be specific — future you revises from these entries.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} max={new Date().toISOString().slice(0, 10)} />
            </div>
            <div className="space-y-1.5">
              <Label>Type of mistake</Label>
              <Select value={form.type} onValueChange={(v) => set('type', v as Mistake['type'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MISTAKE_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>{MISTAKE_TYPE_LABELS[t]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select value={form.subject} onValueChange={(v) => { set('subject', v as Subject); set('chapter', '') }}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUBJECTS.map((s) => (
                    <SelectItem key={s} value={s}>{SUBJECT_META[s].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Chapter</Label>
              <Select value={form.chapter} onValueChange={(v) => set('chapter', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose chapter" />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {CHAPTERS[form.subject].filter((c) => c !== 'Physical Constants').map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Question reference</Label>
              <Input placeholder="e.g. ALLEN Test 5 · Q22" value={form.questionRef} onChange={(e) => set('questionRef', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Source</Label>
              <Select value={form.source} onValueChange={(v) => set('source', v as MForm['source'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MOCK">Mock test</SelectItem>
                  <SelectItem value="PRACTICE">Practice session</SelectItem>
                  <SelectItem value="NONE">Not specified</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="m-desc">What went wrong?</Label>
              <Textarea id="m-desc" rows={3} placeholder="Describe the mistake — concept gap, wrong formula, sign slip, timing issue…" value={form.description} onChange={(e) => set('description', e.target.value)} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="m-sol">Correct approach / solution notes</Label>
              <Textarea id="m-sol" rows={3} placeholder="How should this be solved next time?" value={form.solution} onChange={(e) => set('solution', e.target.value)} />
            </div>
          </div>
          <DialogFooter className="gap-2 pt-1">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={submit} disabled={create.isPending || update.isPending}>
              {editing ? 'Save changes' : 'Record mistake'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(v) => !v && setToDelete(null)}
        title="Delete this mistake entry?"
        description="The entry will be permanently removed from your mistake book."
        confirmLabel="Delete entry"
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
      />
    </div>
  )
}
