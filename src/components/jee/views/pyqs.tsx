'use client'

import { useMemo, useRef, useState } from 'react'
import { usePyqs, useCreatePyq, useUpdatePyq, useDeletePyq, useProfile } from '@/hooks/use-data'
import { SUBJECTS, SUBJECT_META } from '@/lib/chapters'
import { PageHeader, EmptyState, BlockSkeleton, StatCard, ConfirmDialog, fmtDate } from '@/components/jee/primitives'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { Pyq, PyqExam, SheetSubject } from '@/lib/types'
import { PrivateChip } from '@/components/jee/views/sheets-shared'
import {
  Search,
  FileQuestion,
  ExternalLink,
  Download,
  Upload,
  CalendarDays,
  HardDrive,
  Layers,
  Pencil,
  X,
} from 'lucide-react'

type SubjectFilter = 'ALL' | SheetSubject
type ExamFilter = 'ALL' | PyqExam

const MAX_PDF_MB = 50
const SUBJECT_ORDER: Record<SheetSubject, number> = { PHYSICS: 0, CHEMISTRY: 1, MATHEMATICS: 2, GENERAL: 3 }

const SUBJECT_LABELS: Record<SheetSubject, string> = {
  PHYSICS: 'Physics',
  CHEMISTRY: 'Chemistry',
  MATHEMATICS: 'Maths',
  GENERAL: 'Full paper',
}

const EXAM_META: Record<PyqExam, { label: string; bg: string; text: string; border: string }> = {
  MAIN: { label: 'Main', bg: 'bg-sky-500/10', text: 'text-sky-600 dark:text-sky-400', border: 'border-sky-500/25' },
  ADVANCED: { label: 'Advanced', bg: 'bg-violet-500/10', text: 'text-violet-600 dark:text-violet-400', border: 'border-violet-500/25' },
  OTHER: { label: 'Other', bg: 'bg-slate-500/10', text: 'text-slate-600 dark:text-slate-400', border: 'border-slate-500/25' },
}

const ALL_SUBJECT_FILTERS: Array<{ id: SubjectFilter; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'PHYSICS', label: 'Physics' },
  { id: 'CHEMISTRY', label: 'Chemistry' },
  { id: 'MATHEMATICS', label: 'Maths' },
  { id: 'GENERAL', label: 'Full papers' },
]

function SubjectChip({ subject }: { subject: SheetSubject }) {
  const meta = SUBJECT_META[subject]
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[10px] font-medium', meta.bg, meta.text, meta.border)}>
      <span className={cn('size-1.5 rounded-full', meta.solid)} />
      {SUBJECT_LABELS[subject]}
    </span>
  )
}

function ExamChip({ exam }: { exam: PyqExam }) {
  const meta = EXAM_META[exam]
  return (
    <span className={cn('inline-flex items-center rounded-full border px-1.5 py-px text-[10px] font-medium', meta.bg, meta.text, meta.border)}>
      {meta.label}
    </span>
  )
}

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

export function PYQsView() {
  const { data, isLoading } = usePyqs()
  const { data: profile } = useProfile()
  const isAdmin = profile?.role === 'ADMIN'
  const myId = profile?.id
  const pyqs = data?.pyqs ?? []
  const createPyq = useCreatePyq()
  const updatePyq = useUpdatePyq()
  const deletePyq = useDeletePyq()

  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>('ALL')
  const [examFilter, setExamFilter] = useState<ExamFilter>('ALL')
  const [yearFilter, setYearFilter] = useState<'ANY' | number>('ANY')
  const [query, setQuery] = useState('')

  // dialogs
  const [uploadOpen, setUploadOpen] = useState(false)
  const [editing, setEditing] = useState<Pyq | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Pyq | null>(null)

  // Private uploads: a regular user's own paper is visible only to them.
  const isMine = (p: Pyq) => !!p.uploaderId && p.uploaderId === myId
  const canManage = (p: Pyq) => isAdmin || isMine(p)

  const years = useMemo(() => {
    const set = new Set<number>()
    for (const p of pyqs) if (p.year) set.add(p.year)
    return [...set].sort((a, b) => b - a)
  }, [pyqs])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return pyqs
      .filter((p) => {
        if (subjectFilter !== 'ALL' && p.subject !== subjectFilter) return false
        if (examFilter !== 'ALL' && p.exam !== examFilter) return false
        if (yearFilter !== 'ANY' && p.year !== yearFilter) return false
        if (!q) return true
        return (
          p.title.toLowerCase().includes(q) ||
          String(p.year ?? '').includes(q) ||
          (p.description ?? '').toLowerCase().includes(q) ||
          (p.fileName ?? '').toLowerCase().includes(q)
        )
      })
      .sort(
        (a, b) =>
          (b.year ?? 0) - (a.year ?? 0) ||
          SUBJECT_ORDER[a.subject] - SUBJECT_ORDER[b.subject] ||
          a.title.localeCompare(b.title)
      )
  }, [pyqs, subjectFilter, examFilter, yearFilter, query])

  const paperCount = pyqs.length
  const subjectsCovered = new Set(pyqs.map((p) => p.subject)).size
  const totalBytes = pyqs.reduce((acc, p) => acc + p.sizeBytes, 0)
  const yearRange = years.length > 0 ? (years.length === 1 ? `${years[0]}` : `${years[years.length - 1]}–${years[0]}`) : '—'

  return (
    <div className="space-y-4">
      <PageHeader
        title="PYQs"
        subtitle={
          isAdmin
            ? 'Previous year question papers — your uploads are published to every user of the archive.'
            : 'Previous year question papers — your uploads stay private to your account; shared papers come from admins.'
        }
        actions={
          <Button onClick={() => setUploadOpen(true)} className="gap-1.5">
            <Upload className="size-4" /> Upload paper
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Question papers" value={paperCount} suffix={paperCount === 1 ? 'PDF' : 'PDFs'} icon={FileQuestion} iconClass="text-cyan-500 border-cyan-500/25 bg-cyan-500/10" sub="Open in a new tab or download" />
        <StatCard label="Subjects covered" value={subjectsCovered} icon={Layers} iconClass="text-emerald-500 border-emerald-500/25 bg-emerald-500/10" sub="Incl. full papers" />
        <StatCard label="Years" value={yearRange} icon={CalendarDays} iconClass="text-amber-500 border-amber-500/25 bg-amber-500/10" sub="Year span of the archive" />
        <StatCard label="Library size" value={totalBytes > 0 ? (totalBytes / (1024 * 1024)).toFixed(1) : '0'} suffix="MB" icon={HardDrive} iconClass="text-sky-500 border-sky-500/25 bg-sky-500/10" />
      </div>

      {/* Search + exam filter */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search papers by title, year or file name…"
            className="pl-9"
            aria-label="Search previous year papers"
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground">
              Clear
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: 'All exams' },
              { id: 'MAIN', label: 'Main' },
              { id: 'ADVANCED', label: 'Advanced' },
            ] as const
          ).map((k) => (
            <button
              key={k.id}
              onClick={() => setExamFilter(k.id)}
              className={cn(
                'rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors',
                examFilter === k.id ? 'border-primary/40 bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              )}
            >
              {k.label}
            </button>
          ))}
        </div>
      </div>

      {/* Subject + year filters */}
      <div className="flex flex-wrap items-center gap-1.5">
        {ALL_SUBJECT_FILTERS.map((s) => (
          <button
            key={s.id}
            onClick={() => setSubjectFilter(s.id)}
            className={cn(
              'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
              subjectFilter === s.id ? 'border-primary/40 bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            {s.label}
            {s.id !== 'ALL' ? (
              <span className="tabular ml-1.5 text-[10px] opacity-70">{pyqs.filter((x) => x.subject === s.id).length}</span>
            ) : null}
          </button>
        ))}
        {years.length > 0 ? (
          <div className="ml-auto flex items-center gap-1.5">
            <Select value={yearFilter === 'ANY' ? 'ANY' : String(yearFilter)} onValueChange={(v) => setYearFilter(v === 'ANY' ? 'ANY' : Number(v))}>
              <SelectTrigger className="h-8 w-[130px] text-xs" aria-label="Filter by year">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                <SelectItem value="ANY">Any year</SelectItem>
                {years.map((y) => (
                  <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
        {!isLoading && pyqs.length > 0 && shown.length !== pyqs.length ? (
          <span className={cn('text-xs text-muted-foreground', years.length === 0 ? 'ml-auto' : '')}>
            {shown.length} of {pyqs.length} shown
          </span>
        ) : null}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <BlockSkeleton key={i} className="h-44" />
          ))}
        </div>
      ) : pyqs.length === 0 ? (
        <EmptyState
          icon={FileQuestion}
          title="No papers yet"
          description="Build your PYQ archive — upload previous year question papers as PDFs. Your papers stay private to your account, stored safely in your database, ready to open or download anytime."
          action={
            <Button size="sm" onClick={() => setUploadOpen(true)} className="gap-1.5">
              <Upload className="size-3.5" /> Upload your first paper
            </Button>
          }
        />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Nothing matches"
          description="Try a different keyword, or reset the subject, exam and year filters."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery('')
                setSubjectFilter('ALL')
                setExamFilter('ALL')
                setYearFilter('ANY')
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => (
            <PyqCard
              key={p.id}
              pyq={p}
              canManage={canManage(p)}
              privateToYou={!isAdmin && isMine(p)}
              onEdit={() => setEditing(p)}
              onDelete={() => setConfirmDelete(p)}
            />
          ))}
        </div>
      )}

      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} onCreate={createPyq.mutate} pending={createPyq.isPending} isAdmin={isAdmin} />
      <EditDialog pyq={editing} onClose={() => setEditing(null)} onUpdate={updatePyq.mutate} pending={updatePyq.isPending} />

      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(v) => !v && setConfirmDelete(null)}
        title={
          isAdmin
            ? 'Delete for everyone?'
            : confirmDelete && isMine(confirmDelete)
              ? 'Delete your paper?'
              : 'Delete this paper?'
        }
        description={
          isAdmin
            ? `"${confirmDelete?.title ?? ''}" will be permanently removed for ALL users (the stored file is deleted too). This cannot be undone.`
            : confirmDelete && isMine(confirmDelete)
              ? `"${confirmDelete?.title ?? ''}" was visible only to you — it will be permanently deleted (the stored file is deleted too). This cannot be undone.`
              : `"${confirmDelete?.title ?? ''}" will be permanently removed (the stored file is deleted too). This cannot be undone.`
        }
        confirmLabel="Delete"
        onConfirm={() => {
          if (confirmDelete) deletePyq.mutate(confirmDelete.id)
          setConfirmDelete(null)
        }}
      />
    </div>
  )
}

/* ---------------- card ---------------- */

function PyqCard({
  pyq,
  canManage,
  privateToYou,
  onEdit,
  onDelete,
}: {
  pyq: Pyq
  canManage: boolean
  privateToYou: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const fileUrl = `/api/pyqs/${pyq.id}/file`
  return (
    <div className="group flex flex-col rounded-xl border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-shadow hover:shadow-[0_4px_16px_rgba(0,0,0,0.10)]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-cyan-500/25 bg-cyan-500/10 text-cyan-500" aria-hidden>
              <FileQuestion className="size-3.5" />
            </span>
            <p className="min-w-0 truncate text-[13px] font-semibold leading-snug">{pyq.title}</p>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <SubjectChip subject={pyq.subject} />
            <ExamChip exam={pyq.exam} />
            {pyq.year ? (
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3" /> {pyq.year}
              </span>
            ) : null}
            {privateToYou ? <PrivateChip /> : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {canManage ? (
            <button
              onClick={onEdit}
              className="rounded-md p-1.5 text-muted-foreground/60 transition-colors hover:bg-accent hover:text-foreground"
              aria-label={`Edit ${pyq.title}`}
            >
              <Pencil className="size-3.5" />
            </button>
          ) : null}
          {canManage ? (
            <button
              onClick={onDelete}
              className="rounded-md p-1.5 text-muted-foreground/60 transition-colors hover:bg-destructive/10 hover:text-destructive"
              aria-label={`Delete ${pyq.title}`}
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {pyq.description ? (
        <p className="mt-2 line-clamp-2 flex-1 text-[11px] leading-relaxed text-muted-foreground">{pyq.description}</p>
      ) : (
        <div className="flex-1" />
      )}

      <div className="mt-3 flex items-center justify-between border-t pt-2.5">
        <p className="truncate text-[10px] text-muted-foreground">
          {fmtBytes(pyq.sizeBytes)} · added {fmtDate(pyq.createdAt)}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <a
            href={fileUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors hover:bg-accent"
            aria-label={`Open ${pyq.title} in a new tab`}
          >
            Open <ExternalLink className="size-3" />
          </a>
          <a
            href={`${fileUrl}?download=1`}
            className="flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors hover:bg-accent"
            aria-label={`Download ${pyq.title}`}
          >
            <Download className="size-3" />
          </a>
        </div>
      </div>
    </div>
  )
}

/* ---------------- upload dialog ---------------- */

function UploadDialog({
  open,
  onOpenChange,
  onCreate,
  pending,
  isAdmin = false,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onCreate: (payload: FormData) => void
  pending: boolean
  isAdmin?: boolean
}) {
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState<SheetSubject>('PHYSICS')
  const [year, setYear] = useState('')
  const [exam, setExam] = useState<PyqExam>('MAIN')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const reset = () => {
    setFile(null)
    setTitle('')
    setSubject('PHYSICS')
    setYear('')
    setExam('MAIN')
    setDescription('')
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const onPick = (f: File | null) => {
    setError('')
    if (!f) return
    const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    if (!isPdf) {
      setError('Only PDF files are supported.')
      return
    }
    if (f.size > MAX_PDF_MB * 1024 * 1024) {
      setError(`PDF is larger than the ${MAX_PDF_MB} MB limit.`)
      return
    }
    setFile(f)
    if (!title.trim()) setTitle(f.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').trim())
  }

  const submit = () => {
    if (!file) {
      setError('Choose a PDF file first.')
      return
    }
    const fd = new FormData()
    fd.append('file', file)
    fd.append('title', title.trim())
    fd.append('subject', subject)
    fd.append('year', year.trim())
    fd.append('exam', exam)
    fd.append('description', description.trim())
    onCreate(fd)
    onOpenChange(false)
    reset()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset()
        onOpenChange(v)
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload a question paper</DialogTitle>
          <DialogDescription>
            {isAdmin
              ? "PDFs are stored in your database and published to every user's archive (you are an admin)."
              : 'PDFs are stored in your database and stay private to your account — other users cannot see them.'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3.5">
          <div>
            <Input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(e) => onPick(e.target.files?.[0] ?? null)}
              aria-label="Choose a PDF file"
            />
            {file ? (
              <div className="flex items-center gap-2 rounded-lg border bg-secondary/40 px-3 py-2.5">
                <FileQuestion className="size-4 shrink-0 text-cyan-500" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{file.name}</p>
                  <p className="text-[10px] text-muted-foreground">{fmtBytes(file.size)}</p>
                </div>
                <button
                  onClick={() => {
                    setFile(null)
                    if (inputRef.current) inputRef.current.value = ''
                  }}
                  className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                  aria-label="Remove selected file"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => inputRef.current?.click()}
                className="flex w-full flex-col items-center gap-1.5 rounded-lg border border-dashed px-4 py-7 text-center transition-colors hover:border-primary/40 hover:bg-accent/50"
              >
                <Upload className="size-5 text-muted-foreground" />
                <span className="text-xs font-medium">Click to choose a PDF</span>
                <span className="text-[10px] text-muted-foreground">Up to {MAX_PDF_MB} MB</span>
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pyq-title">Title</Label>
            <Input id="pyq-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. JEE Main 2024 — Physics" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select value={subject} onValueChange={(v) => setSubject(v as SheetSubject)}>
                <SelectTrigger aria-label="Subject"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[...SUBJECTS, 'GENERAL' as const].map((s) => (
                    <SelectItem key={s} value={s}>{SUBJECT_LABELS[s]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pyq-year">Year</Label>
              <Input
                id="pyq-year"
                type="number"
                inputMode="numeric"
                min={1990}
                max={2100}
                placeholder="e.g. 2024"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Exam</Label>
            <Select value={exam} onValueChange={(v) => setExam(v as PyqExam)}>
              <SelectTrigger aria-label="Exam"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(EXAM_META) as PyqExam[]).map((e) => (
                  <SelectItem key={e} value={e}>{EXAM_META[e].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pyq-desc">Description</Label>
            <Input id="pyq-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional — shift, session, source…" />
          </div>

          {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={!file || pending} className="gap-1.5">
            <Upload className="size-4" /> {pending ? 'Uploading…' : 'Upload'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------------- edit dialog ---------------- */

function EditDialog({
  pyq,
  onClose,
  onUpdate,
  pending,
}: {
  pyq: Pyq | null
  onClose: () => void
  onUpdate: (payload: { id: string } & Record<string, unknown>) => void
  pending: boolean
}) {
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState<SheetSubject>('PHYSICS')
  const [year, setYear] = useState('')
  const [exam, setExam] = useState<PyqExam>('MAIN')
  const [description, setDescription] = useState('')

  const [lastKey, setLastKey] = useState<string | null>(null)
  const openKey = pyq?.id ?? null
  if (openKey !== lastKey) {
    setLastKey(openKey)
    if (pyq) {
      setTitle(pyq.title)
      setSubject(pyq.subject)
      setYear(pyq.year ? String(pyq.year) : '')
      setExam(pyq.exam)
      setDescription(pyq.description ?? '')
    }
  }

  const submit = () => {
    if (!pyq) return
    onUpdate({ id: pyq.id, title: title.trim(), subject, year: year.trim() ? Number.parseInt(year, 10) : null, exam, description: description.trim() })
    onClose()
  }

  return (
    <Dialog open={!!pyq} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit paper details</DialogTitle>
          <DialogDescription>
            {pyq?.fileName ? `File: ${pyq.fileName} · ${fmtBytes(pyq.sizeBytes ?? 0)}.` : ''} To replace the file itself, delete this paper and upload the new version.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="pyq-edit-title">Title</Label>
            <Input id="pyq-edit-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select value={subject} onValueChange={(v) => setSubject(v as SheetSubject)}>
                <SelectTrigger aria-label="Subject"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[...SUBJECTS, 'GENERAL' as const].map((s) => (
                    <SelectItem key={s} value={s}>{SUBJECT_LABELS[s]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pyq-edit-year">Year</Label>
              <Input
                id="pyq-edit-year"
                type="number"
                inputMode="numeric"
                min={1990}
                max={2100}
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Exam</Label>
            <Select value={exam} onValueChange={(v) => setExam(v as PyqExam)}>
              <SelectTrigger aria-label="Exam"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(EXAM_META) as PyqExam[]).map((e) => (
                  <SelectItem key={e} value={e}>{EXAM_META[e].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pyq-edit-desc">Description</Label>
            <Input id="pyq-edit-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional — shift, session, source…" />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={!title.trim() || pending}>{pending ? 'Saving…' : 'Save changes'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
