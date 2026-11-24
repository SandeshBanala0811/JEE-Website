'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { usePractice, useCreatePractice, useUpdatePractice, useDeletePractice } from '@/hooks/use-data'
import { computePracticeStats } from '@/lib/analytics'
import { PageHeader, SectionCard, EmptyState, StatCard, RowActions, ConfirmDialog, SubjectBadge, DifficultyBadge, fmtDate } from '@/components/jee/primitives'
import { SUBJECT_META, SUBJECTS, CHAPTERS, type Subject } from '@/lib/chapters'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ProgressBar } from '@/components/jee/primitives'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/lib/store'
import { toast } from 'sonner'
import { Plus, PencilLine, BookMarked, Percent, ListChecks, Search, Target } from 'lucide-react'
import type { PracticeEntry } from '@/lib/types'

interface PForm {
  date: string
  subject: Subject
  chapter: string
  topic: string
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  examCategory: 'MAIN' | 'ADVANCED'
  attempted: string
  correct: string
  bookmarked: boolean
  questionRef: string
  notes: string
}

const emptyForm = (): PForm => ({
  date: new Date().toISOString().slice(0, 10),
  subject: 'PHYSICS',
  chapter: '',
  topic: '',
  difficulty: 'MEDIUM',
  examCategory: 'MAIN',
  attempted: '',
  correct: '',
  bookmarked: false,
  questionRef: '',
  notes: '',
})

export function PracticeView() {
  const { data: entries = [], isLoading } = usePractice()
  const create = useCreatePractice()
  const update = useUpdatePractice()
  const del = useDeletePractice()

  const [dialogOpen, setDialogOpen] = useState<boolean>(() => {
    // catch dialog requests fired by the command palette just before this view mounted
    const r = useUiStore.getState().dialogRequest
    return r?.view === 'practice' && r.action === 'add-practice' && Date.now() - r.ts < 4000
  })
  const [editing, setEditing] = useState<PracticeEntry | null>(null)
  const [form, setForm] = useState<PForm>(emptyForm())
  const [toDelete, setToDelete] = useState<PracticeEntry | null>(null)

  const [fSubject, setFSubject] = useState<'ALL' | Subject>('ALL')
  const [fDifficulty, setFDifficulty] = useState<'ALL' | 'EASY' | 'MEDIUM' | 'HARD'>('ALL')
  const [fBookmarked, setFBookmarked] = useState(false)
  const [search, setSearch] = useState('')


  const stats = useMemo(() => computePracticeStats(entries), [entries])

  const openAdd = () => {
    setEditing(null)
    setForm(emptyForm())
    setDialogOpen(true)
  }

  // Open the add-dialog when the command palette requests it.
  // React to dialog requests fired while this view is already mounted
  const handledTs = useRef(useUiStore.getState().dialogRequest?.ts ?? 0)
  useEffect(() => {
    const unsub = useUiStore.subscribe((state) => {
      const req = state.dialogRequest
      if (req && req.ts > handledTs.current && req.view === 'practice' && req.action === 'add-practice') {
        handledTs.current = req.ts
        openAdd()
      }
    })
    return unsub
  }, [])
  const openEdit = (e: PracticeEntry) => {
    setEditing(e)
    setForm({
      date: e.date.slice(0, 10),
      subject: e.subject as Subject,
      chapter: e.chapter,
      topic: e.topic ?? '',
      difficulty: e.difficulty,
      examCategory: e.examCategory,
      attempted: String(e.attempted),
      correct: String(e.correct),
      bookmarked: e.bookmarked,
      questionRef: e.questionRef ?? '',
      notes: e.notes ?? '',
    })
    setDialogOpen(true)
  }
  const set = <K extends keyof PForm>(k: K, v: PForm[K]) => setForm((f) => ({ ...f, [k]: v }))

  const submit = () => {
    if (!form.chapter) {
      toast.error('Please choose a chapter.')
      return
    }
    const attempted = Number(form.attempted) || 0
    const correct = Number(form.correct) || 0
    if (correct > attempted) {
      toast.error('Correct answers cannot exceed attempted questions.')
      return
    }
    const payload = {
      date: form.date,
      subject: form.subject,
      chapter: form.chapter,
      topic: form.topic,
      difficulty: form.difficulty,
      examCategory: form.examCategory,
      attempted,
      correct,
      bookmarked: form.bookmarked,
      questionRef: form.questionRef,
      notes: form.notes,
    }
    if (editing) update.mutate({ id: editing.id, ...payload }, { onSuccess: () => setDialogOpen(false) })
    else create.mutate(payload, { onSuccess: () => setDialogOpen(false) })
  }

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return entries.filter((e) => {
      if (fSubject !== 'ALL' && e.subject !== fSubject) return false
      if (fDifficulty !== 'ALL' && e.difficulty !== fDifficulty) return false
      if (fBookmarked && !e.bookmarked) return false
      if (!q) return true
      return (
        e.chapter.toLowerCase().includes(q) ||
        e.topic?.toLowerCase().includes(q) ||
        e.notes?.toLowerCase().includes(q) ||
        e.questionRef?.toLowerCase().includes(q)
      )
    })
  }, [entries, fSubject, fDifficulty, fBookmarked, search])

  return (
    <div className="space-y-5">
      <PageHeader
        title="Question Practice"
        subtitle="Log question sessions by subject, chapter, topic and difficulty — progress aggregates instantly."
        actions={
          <Button onClick={openAdd} className="gap-1.5">
            <Plus className="size-4" /> Log session
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Questions solved" value={stats.totalQuestions} icon={ListChecks} iconClass="text-sky-500 border-sky-500/25 bg-sky-500/10" sub={`across ${stats.sessions} sessions`} />
        <StatCard label="Accuracy" value={`${stats.accuracy}%`} icon={Percent} iconClass="text-emerald-500 border-emerald-500/25 bg-emerald-500/10" sub={`${stats.totalCorrect} correct · ${stats.totalIncorrect} incorrect`} />
        <StatCard label="Bookmarked" value={stats.bookmarks} icon={BookMarked} iconClass="text-amber-500 border-amber-500/25 bg-amber-500/10" sub="Difficult questions flagged" />
        <StatCard label="Chapters touched" value={stats.chapters.length} icon={Target} iconClass="text-violet-500 border-violet-500/25 bg-violet-500/10" sub="with practice data" />
      </div>

      {/* Chapter-wise progress */}
      <SectionCard title="Chapter-wise progress" subtitle="Aggregated from all practice sessions" contentClass="p-0">
        {stats.chapters.length === 0 ? (
          <div className="p-5 text-sm text-muted-foreground">No practice data yet — log your first session below.</div>
        ) : (
          <div className="grid grid-cols-1 gap-0 sm:grid-cols-2 xl:grid-cols-3">
            {stats.chapters.slice(0, 18).map((c) => {
              const meta = SUBJECT_META[c.subject]
              return (
                <div key={`${c.subject}-${c.chapter}`} className="border-b px-4 py-3 sm:border-r sm:last:border-r-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium">{c.chapter}</p>
                      <p className={cn('text-[11px]', meta.text)}>
                        {SUBJECT_META[c.subject].label} · {c.attempted} Qs · {c.sessions} session{c.sessions === 1 ? '' : 's'}
                      </p>
                    </div>
                    <span className={cn('tabular rounded-full border px-2 py-0.5 text-xs font-semibold', c.accuracy >= 70 ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : c.accuracy >= 50 ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400')}>
                      {c.accuracy}%
                    </span>
                  </div>
                  <ProgressBar value={c.accuracy} className="mt-2" barClass={meta.solid} height="h-1" />
                </div>
              )
            })}
          </div>
        )}
      </SectionCard>

      {/* Sessions */}
      <SectionCard
        title="Practice sessions"
        subtitle={`${visible.length} of ${entries.length} sessions`}
        contentClass="p-0"
        actions={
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
                  <SelectItem key={s} value={s}>
                    {SUBJECT_META[s].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={fDifficulty} onValueChange={(v) => setFDifficulty(v as typeof fDifficulty)}>
              <SelectTrigger className="h-8 w-[110px] text-xs" aria-label="Filter difficulty">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All levels</SelectItem>
                <SelectItem value="EASY">Easy</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="HARD">Hard</SelectItem>
              </SelectContent>
            </Select>
            <label className="flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs text-muted-foreground">
              <Switch checked={fBookmarked} onCheckedChange={setFBookmarked} aria-label="Only bookmarked" />
              Starred
            </label>
          </div>
        }
      >
        {isLoading ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded bg-muted" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            className="border-0"
            icon={PencilLine}
            title={entries.length ? 'No sessions match your filters' : 'No practice sessions yet'}
            description={entries.length ? 'Try clearing the search or filters.' : 'Log a session after your next question bank round — chapter progress builds automatically.'}
            action={
              <Button onClick={openAdd} className="gap-1.5" size="sm">
                <Plus className="size-3.5" /> Log session
              </Button>
            }
          />
        ) : (
          <div className="divide-y">
            {visible.slice(0, 40).map((e) => (
              <div key={e.id} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-accent/40">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <SubjectBadge subject={e.subject} />
                    <span className="text-[13px] font-medium">{e.chapter}</span>
                    <DifficultyBadge level={e.difficulty} />
                    {e.bookmarked ? <BookMarked className="size-3.5 fill-amber-400 text-amber-400" aria-label="Bookmarked" /> : null}
                    {e.examCategory === 'ADVANCED' ? <span className="rounded-full bg-violet-500/10 px-1.5 py-0.5 text-[10px] font-medium text-violet-500">Adv</span> : null}
                  </div>
                  {e.topic ? <p className="mt-0.5 truncate text-xs text-muted-foreground">{e.topic}</p> : null}
                  {e.notes ? <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{e.notes}</p> : null}
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <div className="text-right">
                    <p className="tabular text-sm font-semibold">
                      {e.correct}
                      <span className="text-xs font-normal text-muted-foreground">/{e.attempted}</span>
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {Math.round((e.correct / Math.max(1, e.attempted)) * 100)}% · {fmtDate(e.date)}
                    </p>
                  </div>
                  <RowActions onEdit={() => openEdit(e)} onDelete={() => setToDelete(e)} />
                </div>
              </div>
            ))}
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
            <DialogTitle>{editing ? 'Edit practice session' : 'Log practice session'}</DialogTitle>
            <DialogDescription>Incorrect answers are auto-calculated as attempted minus correct.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} max={new Date().toISOString().slice(0, 10)} />
            </div>
            <div className="space-y-1.5">
              <Label>Exam category</Label>
              <Select value={form.examCategory} onValueChange={(v) => set('examCategory', v as 'MAIN' | 'ADVANCED')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MAIN">JEE Main</SelectItem>
                  <SelectItem value="ADVANCED">JEE Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select
                value={form.subject}
                onValueChange={(v) => {
                  set('subject', v as Subject)
                  set('chapter', '')
                }}
              >
                <SelectTrigger>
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
            </div>
            <div className="space-y-1.5">
              <Label>Chapter</Label>
              <Select value={form.chapter} onValueChange={(v) => set('chapter', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose chapter" />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {CHAPTERS[form.subject].filter((c) => c !== 'Physical Constants').map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="p-topic">Topic (optional)</Label>
              <Input id="p-topic" placeholder="e.g. Rolling motion on inclines" value={form.topic} onChange={(e) => set('topic', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Difficulty</Label>
              <Select value={form.difficulty} onValueChange={(v) => set('difficulty', v as PForm['difficulty'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EASY">Easy</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="HARD">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-att">Attempted</Label>
                <Input id="p-att" type="number" min={0} value={form.attempted} onChange={(e) => set('attempted', e.target.value)} placeholder="0" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-corr">Correct</Label>
                <Input id="p-corr" type="number" min={0} value={form.correct} onChange={(e) => set('correct', e.target.value)} placeholder="0" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-ref">Question reference (optional)</Label>
              <Input id="p-ref" placeholder="e.g. HC Verma Ch 8 Ex 12" value={form.questionRef} onChange={(e) => set('questionRef', e.target.value)} />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={form.bookmarked} onCheckedChange={(v) => set('bookmarked', v === true)} aria-label="Bookmark as difficult" />
                Bookmark difficult
              </label>
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="p-notes">Notes (optional)</Label>
              <Textarea id="p-notes" rows={2} placeholder="What to remember from this session?" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
            </div>
          </div>
          <DialogFooter className="gap-2 pt-1">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={create.isPending || update.isPending}>
              {editing ? 'Save changes' : 'Log session'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(v) => !v && setToDelete(null)}
        title="Delete practice session?"
        description="This entry will be removed and chapter progress will update."
        confirmLabel="Delete entry"
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
      />
    </div>
  )
}

