'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useMockTests, useCreateMockTest, useUpdateMockTest, useDeleteMockTest } from '@/hooks/use-data'
import { useUiStore } from '@/lib/store'
import { PageHeader, SectionCard, EmptyState, RowActions, ConfirmDialog, ExamTypeBadge, fmtDate, fmtTime, StatCard } from '@/components/jee/primitives'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DonutChart } from '@/components/jee/charts'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { Plus, ClipboardList, FileText, Trophy, Clock3, Filter } from 'lucide-react'
import { bitsatBonusSections, examChoices, examPreset, EXAM_NAMES, mockMaximum, mockTotal, scoreMock, sectionScore, subjectMaximum, validateScoring, type ExamType, type MockScoring } from '@/lib/mock-scoring'
import type { MockTest } from '@/lib/types'

interface FormState {
  name: string
  date: string
  examType: ExamType
  scoring: MockScoring
  physics: string
  chemistry: string
  math: string
  maxPerSubject: string
  attempted: string
  correct: string
  incorrect: string
  unattempted: string
  timeTaken: string
  remarks: string
}

const emptyForm = (): FormState => ({
  name: '',
  date: new Date().toISOString().slice(0, 10),
  examType: 'MAIN',
  scoring: examPreset('MAIN'),
  physics: '',
  chemistry: '',
  math: '',
  maxPerSubject: '100',
  attempted: '',
  correct: '',
  incorrect: '',
  unattempted: '',
  timeTaken: '180',
  remarks: '',
})

const n = (v: string) => (v === '' ? 0 : Math.max(0, Number(v) || 0))

export function MockTestsView() {
  const { data: tests = [], isLoading } = useMockTests()
  const create = useCreateMockTest()
  const update = useUpdateMockTest()
  const del = useDeleteMockTest()

  const [dialogOpen, setDialogOpen] = useState<boolean>(() => {
    // catch dialog requests fired by the command palette just before this view mounted
    const r = useUiStore.getState().dialogRequest
    return r?.view === 'mock-tests' && r.action === 'add-mock' && Date.now() - r.ts < 4000
  })
  const [editing, setEditing] = useState<MockTest | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm())
  const [detail, setDetail] = useState<MockTest | null>(null)
  const [toDelete, setToDelete] = useState<MockTest | null>(null)
  const [filterType, setFilterType] = useState<'ALL' | ExamType>('ALL')
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'score-desc' | 'score-asc' | 'accuracy-desc'>('date-desc')


  const openAdd = () => {
    setEditing(null)
    setForm(emptyForm())
    setDialogOpen(true)
  }

  // Command palette dialog request
  // Open the add-dialog when the command palette (or another view) requests it.
  // Zustand is an external store, so we subscribe imperatively and open in the callback.
  // React to dialog requests fired while this view is already mounted
  const handledTs = useRef(useUiStore.getState().dialogRequest?.ts ?? 0)
  useEffect(() => {
    const unsub = useUiStore.subscribe((state) => {
      const req = state.dialogRequest
      if (req && req.ts > handledTs.current && req.view === 'mock-tests' && req.action === 'add-mock') {
        handledTs.current = req.ts
        openAdd()
      }
    })
    return unsub
  }, [])

  const openEdit = (t: MockTest) => {
    setEditing(t)
    setForm({
      name: t.name,
      date: t.date.slice(0, 10),
      examType: t.examType,
      scoring: t.scoring ?? examPreset(t.examType),
      physics: String(t.physics),
      chemistry: String(t.chemistry),
      math: String(t.math),
      maxPerSubject: String(t.maxPerSubject),
      attempted: String(t.attempted),
      correct: String(t.correct),
      incorrect: String(t.incorrect),
      unattempted: String(t.unattempted),
      timeTaken: String(t.timeTaken),
      remarks: t.remarks ?? '',
    })
    setDialogOpen(true)
  }

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }))

  const usesSections = form.examType !== 'MAIN' && form.examType !== 'ADVANCED'
  const calculated = usesSections ? scoreMock(form.scoring) : null
  const total = calculated?.total ?? [form.physics, form.chemistry, form.math].reduce((sum, field) => sum + (Number(field) || 0), 0)
  const maxTotal = calculated?.maxTotal ?? Math.max(10, n(form.maxPerSubject)) * 3
  const attempted = calculated?.attempted ?? n(form.attempted)
  const accuracy = attempted ? Math.round(((calculated?.correct ?? n(form.correct)) / attempted) * 100) : 0

  const submit = () => {
    if (!form.name.trim()) {
      toast.error('Please give the test a name.')
      return
    }
    const scoring = usesSections ? validateScoring(form.examType, form.scoring) : null
    if (usesSections && !scoring) {
      toast.error('Check the exam name, marking rules and question counts.')
      return
    }
    const payload = {
      name: form.name.trim(),
      date: form.date,
      examType: form.examType,
      scoring,
      physics: Number(form.physics) || 0,
      chemistry: Number(form.chemistry) || 0,
      math: Number(form.math) || 0,
      maxPerSubject: Math.max(10, n(form.maxPerSubject)),
      attempted: n(form.attempted),
      correct: n(form.correct),
      incorrect: n(form.incorrect),
      unattempted: n(form.unattempted),
      timeTaken: Math.max(1, n(form.timeTaken) || 180),
      remarks: form.remarks,
    }
    if (!usesSections && n(form.correct) > n(form.attempted)) {
      toast.error('Correct answers cannot exceed attempted questions.')
      return
    }
    if (editing) {
      update.mutate({ id: editing.id, ...payload }, { onSuccess: () => setDialogOpen(false) })
    } else {
      create.mutate(payload, { onSuccess: () => setDialogOpen(false) })
    }
  }

  const visible = useMemo(() => {
    let list = [...tests]
    if (filterType !== 'ALL') list = list.filter((t) => t.examType === filterType)
    const totalOf = mockTotal
    const accOf = (t: MockTest) => (t.attempted ? t.correct / t.attempted : 0)
    switch (sortBy) {
      case 'date-asc':
        list.sort((a, b) => a.date.localeCompare(b.date))
        break
      case 'score-desc':
        list.sort((a, b) => totalOf(b) - totalOf(a))
        break
      case 'score-asc':
        list.sort((a, b) => totalOf(a) - totalOf(b))
        break
      case 'accuracy-desc':
        list.sort((a, b) => accOf(b) - accOf(a))
        break
      default:
        list.sort((a, b) => b.date.localeCompare(a.date))
    }
    return list
  }, [tests, filterType, sortBy])

  const best = tests.length ? Math.max(...tests.map(mockTotal)) : 0
  const avg = tests.length ? Math.round((tests.reduce((a, t) => a + mockTotal(t), 0) / tests.length) * 10) / 10 : 0

  return (
    <div className="space-y-5">
      <PageHeader
        title="Mock Test Tracker"
        subtitle="Every attempt, recorded and analysed — totals and accuracy compute automatically."
        actions={
          <Button onClick={openAdd} className="gap-1.5">
            <Plus className="size-4" /> Add mock test
          </Button>
        }
      />

      {tests.length === 0 && !isLoading ? (
        <EmptyState
          icon={ClipboardList}
          title="Track your first mock test"
          description="Record scores per subject, questions attempted, accuracy and time. ApexJEE turns them into trends automatically."
          action={
            <Button onClick={openAdd} className="gap-1.5">
              <Plus className="size-4" /> Add mock test
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Tests recorded" value={tests.length} icon={ClipboardList} />
            <StatCard label="Personal best" value={best} suffix="/ 300" icon={Trophy} />
            <StatCard label="Average" value={avg} suffix="/ 300" icon={FileText} />
            <StatCard
              label="Total test time"
              value={fmtTime(tests.reduce((a, t) => a + t.timeTaken, 0))}
              icon={Clock3}
             
            />
          </div>

          <SectionCard
            title="Test history"
            subtitle={`${visible.length} of ${tests.length} tests shown`}
            contentClass="p-0"
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Select value={filterType} onValueChange={(v) => setFilterType(v as typeof filterType)}>
                  <SelectTrigger className="h-8 w-[130px] text-xs" aria-label="Filter by exam type">
                    <Filter className="size-3.5 text-primary" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All exams</SelectItem>
                    {examChoices.map(([type, label]) => <SelectItem key={type} value={type}>{label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
                  <SelectTrigger className="h-8 w-[150px] text-xs" aria-label="Sort tests">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date-desc">Newest first</SelectItem>
                    <SelectItem value="date-asc">Oldest first</SelectItem>
                    <SelectItem value="score-desc">Highest score</SelectItem>
                    <SelectItem value="score-asc">Lowest score</SelectItem>
                    <SelectItem value="accuracy-desc">Best accuracy</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            }
          >
            {isLoading ? (
              <div className="space-y-2 p-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-10 animate-pulse rounded bg-muted" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="min-w-[170px]">Test</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="hidden text-right lg:table-cell">P / C / M</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">%</TableHead>
                      <TableHead className="hidden text-right md:table-cell">Accuracy</TableHead>
                      <TableHead className="hidden text-right xl:table-cell">Time</TableHead>
                      <TableHead className="w-10" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((t) => {
                      const total = mockTotal(t)
                      const pct = Math.round((total / (mockMaximum(t))) * 100)
                      const acc = Math.round((t.correct / Math.max(1, t.attempted)) * 100)
                      return (
                        <TableRow key={t.id} className="cursor-pointer" onClick={() => setDetail(t)}>
                          <TableCell className="max-w-[170px] truncate font-medium">{t.name}</TableCell>
                          <TableCell className="whitespace-nowrap text-muted-foreground">{fmtDate(t.date)}</TableCell>
                          <TableCell>
                            <ExamTypeBadge type={t.examType} />
                          </TableCell>
                          <TableCell className="tabular hidden text-right text-muted-foreground lg:table-cell">
                            {Math.round(t.physics)} / {Math.round(t.chemistry)} / {Math.round(t.math)}
                          </TableCell>
                          <TableCell className="tabular whitespace-nowrap text-right font-semibold">
                            {total}
                            <span className="text-xs font-normal text-muted-foreground">/{mockMaximum(t)}</span>
                          </TableCell>
                          <TableCell className="tabular font-metric text-right">
                            <span
                              className={cn(
                                'rounded px-1.5 py-0.5 text-xs font-medium',
                                pct >= 66 ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : pct >= 40 ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                              )}
                            >
                              {pct}%
                            </span>
                          </TableCell>
                          <TableCell className="tabular hidden text-right text-muted-foreground md:table-cell">{acc}%</TableCell>
                          <TableCell className="hidden whitespace-nowrap text-right text-muted-foreground xl:table-cell">{fmtTime(t.timeTaken)}</TableCell>
                          <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                            <RowActions onEdit={() => openEdit(t)} onDelete={() => setToDelete(t)} />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </SectionCard>
        </>
      )}

      {/* Add/Edit dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(v) => {
          setDialogOpen(v)
          if (!v) useUiStore.getState().clearDialogRequest()
        }}
      >
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit mock test' : 'Add mock test'}</DialogTitle>
            <DialogDescription>Totals, percentage and accuracy are computed as you type.</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="col-span-2 space-y-1.5 md:col-span-3">
              <Label htmlFor="mt-name">Test name</Label>
              <Input id="mt-name" placeholder="e.g. ALLEN Full Test 7" value={form.name} onChange={(e) => set('name', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mt-date">Date</Label>
              <Input id="mt-date" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} max={new Date().toISOString().slice(0, 10)} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Exam type</Label>
              <Select value={form.examType} onValueChange={(value) => {
                const examType = value as ExamType
                setForm((current) => ({ ...current, examType, scoring: examPreset(examType) }))
              }}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {examChoices.map(([type, label]) => <SelectItem key={type} value={type}>{label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {!usesSections && (
              <div className="space-y-1.5">
                <Label htmlFor="mt-max">Max marks / subject</Label>
                <Input id="mt-max" type="number" min={10} value={form.maxPerSubject} onChange={(e) => set('maxPerSubject', e.target.value)} />
              </div>
            )}
          </div>

          {usesSections ? (
            <SectionScoring value={form.scoring} custom={form.examType === 'CUSTOM'} bitsat={form.examType === 'BITSAT'} onChange={(value) => set('scoring', value)} />
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                {(['physics', 'chemistry', 'math'] as const).map((k) => (
                  <div key={k} className="space-y-1.5">
                    <Label htmlFor={`mt-${k}`}>{k === 'math' ? 'Mathematics' : k.charAt(0).toUpperCase() + k.slice(1)} marks</Label>
                    <Input id={`mt-${k}`} type="number" step="any" placeholder="0" value={form[k]} onChange={(e) => set(k, e.target.value)} />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="mt-att">Attempted</Label>
                  <Input id="mt-att" type="number" min={0} placeholder="0" value={form.attempted} onChange={(e) => set('attempted', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mt-corr">Correct</Label>
                  <Input id="mt-corr" type="number" min={0} placeholder="0" value={form.correct} onChange={(e) => set('correct', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mt-inc">Incorrect</Label>
                  <Input id="mt-inc" type="number" min={0} placeholder="0" value={form.incorrect} onChange={(e) => set('incorrect', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mt-unatt">Unattempted</Label>
                  <Input id="mt-unatt" type="number" min={0} placeholder="0" value={form.unattempted} onChange={(e) => set('unattempted', e.target.value)} />
                </div>
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="mt-time">Time taken (min)</Label>
              <Input id="mt-time" type="number" min={1} value={form.timeTaken} onChange={(e) => set('timeTaken', e.target.value)} />
            </div>
            <div className="col-span-2 flex items-end">
              <div className="grid w-full grid-cols-3 gap-2">
                <div className="rounded-lg border bg-secondary/40 px-3 py-2 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Total</p>
                  <p className="tabular font-metric text-sm font-semibold">
                    {total}/{maxTotal}
                  </p>
                </div>
                <div className="rounded-lg border bg-secondary/40 px-3 py-2 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Percent</p>
                  <p className="tabular font-metric text-sm font-semibold">{maxTotal ? Math.round((total / maxTotal) * 100) : 0}%</p>
                </div>
                <div className="rounded-lg border bg-secondary/40 px-3 py-2 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Accuracy</p>
                  <p className="tabular font-metric text-sm font-semibold">{accuracy}%</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mt-remarks">Remarks &amp; observations (optional)</Label>
            <Textarea id="mt-remarks" rows={3} placeholder="What went well? What cost you marks?" value={form.remarks} onChange={(e) => set('remarks', e.target.value)} />
          </div>

          <DialogFooter className="gap-2 pt-1">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={create.isPending || update.isPending}>
              {editing ? 'Save changes' : 'Save test'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail report */}
      <Dialog open={!!detail} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
          {detail && <TestReport test={detail} onEdit={() => { setDetail(null); openEdit(detail) }} />}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(v) => !v && setToDelete(null)}
        title="Delete this mock test?"
        description={`"${toDelete?.name}" will be permanently removed and all analytics will update.`}
        confirmLabel="Delete test"
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
      />
    </div>
  )
}

function TestReport({ test, onEdit }: { test: MockTest; onEdit: () => void }) {
  const total = mockTotal(test)
  const maxTotal = tesmockMaximum(t)
  const pct = Math.round((total / maxTotal) * 100)
  const acc = Math.round((test.correct / Math.max(1, test.attempted)) * 100)
  const scoring = test.scoring
  const subjects = scoring
    ? scoring.sections.map((section, i) => ({
      label: section.label,
      value: sectionScore(section, scoring),
      maximum: section.questions * scoring.marks,
      color: ['#f5b700', '#22c55e', '#8b5cf6'][i] ?? '#d9461f',
    }))
    : [
      { label: 'Physics', value: test.physics, maximum: subjectMaximum(test, 'physics'), color: '#f5b700' },
      { label: 'Chemistry', value: test.chemistry, maximum: subjectMaximum(test, 'chemistry'), color: '#22c55e' },
      { label: 'Mathematics', value: test.math, maximum: subjectMaximum(test, 'math'), color: '#8b5cf6' },
    ]
  const attempts = [
    { label: 'Correct', value: test.correct, color: '#10b981' },
    { label: 'Incorrect', value: test.incorrect, color: '#f43f5e' },
    { label: 'Unattempted', value: test.unattempted, color: '#64748b' },
  ]

  return (
    <div>
      <DialogHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <DialogTitle>{test.name}</DialogTitle>
            <DialogDescription>
              {fmtDate(test.date)} · {test.scoring?.examName ?? EXAM_NAMES[test.examType]} · {fmtTime(test.timeTaken)}
            </DialogDescription>
          </div>
          <Button variant="outline" size="sm" onClick={onEdit}>
            Edit
          </Button>
        </div>
      </DialogHeader>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg border bg-secondary/40 px-3 py-2.5">
          <p className="tabular font-metric text-xl font-semibold">{total}</p>
          <p className="text-[11px] text-muted-foreground">score / {maxTotal}</p>
        </div>
        <div className="rounded-lg border bg-secondary/40 px-3 py-2.5">
          <p className="tabular font-metric text-xl font-semibold">{pct}%</p>
          <p className="text-[11px] text-muted-foreground">percentage</p>
        </div>
        <div className="rounded-lg border bg-secondary/40 px-3 py-2.5">
          <p className="tabular font-metric text-xl font-semibold">{acc}%</p>
          <p className="text-[11px] text-muted-foreground">accuracy</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-xs font-medium text-muted-foreground">Subject split</p>
          <DonutChart segments={subjects} centerLabel={`${total}`} centerSub="marks" height={150} />
          <div className="mt-1 space-y-1">
            {subjects.map((s) => (
              <div key={s.label} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="size-2 rounded-full" style={{ background: s.color }} />
                  {s.label}
                </span>
                <span className="tabular font-medium">
                  {s.value}/{s.maximum}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-muted-foreground">Attempt breakdown</p>
          <DonutChart segments={attempts} centerLabel={`${test.correct}/${test.attempted}`} centerSub="correct" height={150} />
          <div className="mt-1 space-y-1">
            {attempts.map((s) => (
              <div key={s.label} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="size-2 rounded-full" style={{ background: s.color }} />
                  {s.label}
                </span>
                <span className="tabular font-medium">{s.value} Qs</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {test.remarks ? (
        <div className="mt-4 rounded-lg border bg-secondary/30 p-3">
          <p className="mb-1 text-xs font-medium text-muted-foreground">Remarks &amp; observations</p>
          <p className="text-sm leading-relaxed">{test.remarks}</p>
        </div>
      ) : null}
    </div>
  )
}

function SectionScoring({ value, custom, bitsat, onChange }: {
  value: MockScoring
  custom: boolean
  bitsat: boolean
  onChange: (value: MockScoring) => void
}) {
  const updateSection = (index: number, update: Partial<MockScoring['sections'][number]>) => {
    onChange({ ...value, sections: value.sections.map((section, i) => i === index ? { ...section, ...update } : section) })
  }

  return (
    <div className="grid gap-3 rounded-xl border bg-card p-3">
      {custom ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-sm">Exam name
            <Input maxLength={80} value={value.examName} onChange={(e) => onChange({ ...value, examName: e.target.value })} />
          </label>
          <label className="grid gap-1 text-sm">Marks per correct
            <Input type="number" min="0.01" max={100} step="0.01" value={value.marks} onChange={(e) => onChange({ ...value, marks: Number(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">Penalty per wrong
            <Input type="number" min={0} max={100} step="0.01" value={value.penalty} onChange={(e) => onChange({ ...value, penalty: Number(e.target.value) })} />
          </label>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">+{value.marks} per correct · {value.penalty ? `−${value.penalty} per wrong` : 'No negative marking'}</p>
      )}
      {bitsat && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={Boolean(value.bonus)} onChange={(e) => onChange({
            ...value, bonus: e.target.checked,
            sections: e.target.checked ? [...value.sections.slice(0, 5), ...bitsatBonusSections] : value.sections.slice(0, 5),
          })} />
          <span>Include bonus questions <span className="block text-xs text-muted-foreground">Available after attempting all 130 main questions.</span></span>
        </label>
      )}
      {value.sections.map((section, index) => (
        <div key={index} className="space-y-2 border-t pt-3">
          <div className="flex items-center justify-between gap-2">
            {custom && index >= 3 ? (
              <Input aria-label={`Section ${index + 1} name`} maxLength={80} value={section.label} onChange={(e) => updateSection(index, { label: e.target.value })} />
            ) : <p className="text-sm font-semibold">{section.label}</p>}
            {custom && index >= 3 && (
              <Button variant="ghost" size="sm" onClick={() => onChange({ ...value, sections: value.sections.filter((_, i) => i !== index) })}>Remove</Button>
            )}
            <span className="shrink-0 text-xs text-muted-foreground tabular">{sectionScore(section, value)} / {section.questions * value.marks}</span>
          </div>
          <div className="grid grid-cols-3 items-end gap-2">
            <label className="grid gap-1 text-xs">Questions
              <Input aria-label={`${section.label} questions`} type="number" min={1} max={1000} value={section.questions} readOnly={!custom} onChange={(e) => updateSection(index, { questions: Number(e.target.value) })} />
            </label>
            <label className="grid gap-1 text-xs">Correct
              <Input aria-label={`${section.label} correct`} type="number" min={0} max={section.questions} value={section.correct} onChange={(e) => updateSection(index, { correct: Number(e.target.value) })} />
            </label>
            <label className="grid gap-1 text-xs">Wrong
              <Input aria-label={`${section.label} wrong`} type="number" min={0} max={section.questions} value={section.incorrect} onChange={(e) => updateSection(index, { incorrect: Number(e.target.value) })} />
            </label>
          </div>
        </div>
      ))}
      {custom && value.sections.length < 10 && (
        <Button variant="outline" onClick={() => onChange({ ...value, sections: [...value.sections, { label: '', questions: 10, correct: 0, incorrect: 0 }] })}>Add section</Button>
      )}
    </div>
  )
}
