'use client'

import { useMemo, useRef, useState } from 'react'
import { useSheets, useCreateSheet, useUpdateSheet, useDeleteSheet } from '@/hooks/use-data'
import { CHAPTERS, SUBJECTS, SUBJECT_META } from '@/lib/chapters'
import { Latex } from '@/components/jee/latex'
import { PageHeader, EmptyState, BlockSkeleton, StatCard, ConfirmDialog, fmtDate } from '@/components/jee/primitives'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { Sheet, SheetSubject } from '@/lib/types'
import {
  Search,
  FileText,
  FileStack,
  NotebookPen,
  ExternalLink,
  Download,
  Upload,
  Plus,
  Eye,
  HardDrive,
  MapPin,
  Pencil,
  X,
} from 'lucide-react'

type SubjectFilter = 'ALL' | SheetSubject
type KindFilter = 'ALL' | 'PDF' | 'NOTE'
type ChapterOption = { value: string; label: string }

const MAX_PDF_MB = 25
const SUBJECT_ORDER: Record<SheetSubject, number> = { PHYSICS: 0, CHEMISTRY: 1, MATHEMATICS: 2, GENERAL: 3 }

const GENERAL_META = {
  bg: 'bg-slate-500/10',
  text: 'text-slate-600 dark:text-slate-400',
  border: 'border-slate-500/25',
  solid: 'bg-slate-400',
  label: 'General',
}

const ALL_SUBJECT_FILTERS: Array<{ id: SubjectFilter; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'PHYSICS', label: 'Physics' },
  { id: 'CHEMISTRY', label: 'Chemistry' },
  { id: 'MATHEMATICS', label: 'Maths' },
  { id: 'GENERAL', label: 'General' },
]

function subjectMeta(subject: SheetSubject) {
  return subject === 'GENERAL' ? GENERAL_META : SUBJECT_META[subject]
}

/** Subject chip that also handles the GENERAL subject (SUBJECT_META has no entry for it). */
function SubjectChip({ subject }: { subject: SheetSubject }) {
  const meta = subjectMeta(subject)
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[10px] font-medium', meta.bg, meta.text, meta.border)}>
      <span className={cn('size-1.5 rounded-full', meta.solid)} />
      {meta.label}
    </span>
  )
}

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function chapterOptions(subject: SheetSubject, current?: string | null): ChapterOption[] {
  const options: ChapterOption[] = [{ value: 'NONE', label: 'Whole syllabus / general' }]
  const list = subject === 'GENERAL' ? [] : (CHAPTERS[subject] ?? [])
  for (const c of list) options.push({ value: c, label: c })
  // keep an existing tag selectable even if it is not in the canon list
  if (current && !options.some((o) => o.value === current)) options.push({ value: current, label: current })
  return options
}

/** Renders note text as paragraphs; inline $...$ segments go through KaTeX. */
function NoteContent({ text }: { text: string }) {
  const blocks = useMemo(() => text.split(/\n{2,}/).filter((b) => b.trim()), [text])
  return (
    <div className="space-y-3">
      {blocks.map((block, bi) => (
        <p key={bi} className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
          {block.split(/(\$[^$\n]+\$)/g).map((part, pi) =>
            part.length > 2 && part.startsWith('$') && part.endsWith('$') ? (
              <Latex key={pi} tex={part.slice(1, -1)} display={false} />
            ) : (
              <span key={pi}>{part}</span>
            )
          )}
        </p>
      ))}
    </div>
  )
}

export function SheetsView() {
  const { data, isLoading } = useSheets()
  const sheets = data?.sheets ?? []
  const createSheet = useCreateSheet()
  const updateSheet = useUpdateSheet()
  const deleteSheet = useDeleteSheet()

  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>('ALL')
  const [kindFilter, setKindFilter] = useState<KindFilter>('ALL')
  const [query, setQuery] = useState('')

  // dialogs
  const [uploadOpen, setUploadOpen] = useState(false)
  const [noteDialog, setNoteDialog] = useState<{ mode: 'create' } | { mode: 'edit'; sheet: Sheet } | null>(null)
  const [pdfEditing, setPdfEditing] = useState<Sheet | null>(null)
  const [viewing, setViewing] = useState<Sheet | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Sheet | null>(null)

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return sheets
      .filter((s) => {
        if (subjectFilter !== 'ALL' && s.subject !== subjectFilter) return false
        if (kindFilter !== 'ALL' && s.kind !== kindFilter) return false
        if (!q) return true
        return (
          s.title.toLowerCase().includes(q) ||
          (s.chapter ?? '').toLowerCase().includes(q) ||
          (s.description ?? '').toLowerCase().includes(q) ||
          (s.fileName ?? '').toLowerCase().includes(q) ||
          (s.noteContent ?? '').toLowerCase().includes(q)
        )
      })
      .sort(
        (a, b) =>
          SUBJECT_ORDER[a.subject] - SUBJECT_ORDER[b.subject] ||
          (a.kind === b.kind ? a.title.localeCompare(b.title) : a.kind === 'PDF' ? -1 : 1)
      )
  }, [sheets, subjectFilter, kindFilter, query])

  const pdfCount = sheets.filter((s) => s.kind === 'PDF').length
  const noteCount = sheets.filter((s) => s.kind === 'NOTE').length
  const totalBytes = sheets.reduce((acc, s) => acc + (s.kind === 'PDF' ? s.sizeBytes : 0), 0)
  const chaptersTagged = new Set(sheets.map((s) => s.chapter).filter(Boolean)).size

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sheets & Notes"
        subtitle="Every formula sheet, booklet and short note in one place — open PDFs in a new tab, download them, or write your own notes."
        actions={
          <>
            <Button variant="outline" onClick={() => setNoteDialog({ mode: 'create' })} className="gap-1.5">
              <NotebookPen className="size-4" /> New note
            </Button>
            <Button onClick={() => setUploadOpen(true)} className="gap-1.5">
              <Upload className="size-4" /> Upload PDF
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Formula sheets" value={pdfCount} suffix="PDFs" icon={FileStack} iconClass="text-rose-500 border-rose-500/25 bg-rose-500/10" sub="Open in a new tab or download" />
        <StatCard label="Short notes" value={noteCount} icon={NotebookPen} iconClass="text-amber-500 border-amber-500/25 bg-amber-500/10" sub="Quick revision notes" />
        <StatCard label="Library size" value={totalBytes > 0 ? (totalBytes / (1024 * 1024)).toFixed(1) : '0'} suffix="MB" icon={HardDrive} iconClass="text-emerald-500 border-emerald-500/25 bg-emerald-500/10" />
        <StatCard label="Chapters tagged" value={chaptersTagged} icon={MapPin} iconClass="text-sky-500 border-sky-500/25 bg-sky-500/10" sub="Across all materials" />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sheets, notes, chapters, file names…"
            className="pl-9"
            aria-label="Search sheets and notes"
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
              { id: 'ALL', label: 'All', icon: FileStack },
              { id: 'PDF', label: 'PDFs', icon: FileText },
              { id: 'NOTE', label: 'Notes', icon: NotebookPen },
            ] as const
          ).map((k) => (
            <button
              key={k.id}
              onClick={() => setKindFilter(k.id)}
              className={cn(
                'flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors',
                kindFilter === k.id ? 'border-primary/40 bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              )}
            >
              <k.icon className="size-3" /> {k.label}
            </button>
          ))}
        </div>
      </div>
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
              <span className="tabular ml-1.5 text-[10px] opacity-70">{sheets.filter((x) => x.subject === s.id).length}</span>
            ) : null}
          </button>
        ))}
        {!isLoading && sheets.length > 0 && shown.length !== sheets.length ? (
          <span className="ml-auto text-xs text-muted-foreground">
            {shown.length} of {sheets.length} shown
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
      ) : sheets.length === 0 ? (
        <EmptyState
          icon={FileStack}
          title="No sheets or notes yet"
          description="Upload your first formula sheet PDF, or write a short note — everything lives here and is stored safely in your database."
          action={
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setUploadOpen(true)} className="gap-1.5">
                <Upload className="size-3.5" /> Upload PDF
              </Button>
              <Button size="sm" variant="outline" onClick={() => setNoteDialog({ mode: 'create' })} className="gap-1.5">
                <Plus className="size-3.5" /> New note
              </Button>
            </div>
          }
        />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Nothing matches"
          description="Try a different keyword, or reset the subject and type filters."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery('')
                setSubjectFilter('ALL')
                setKindFilter('ALL')
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((s) => (
            <SheetCard
              key={s.id}
              sheet={s}
              onView={() => setViewing(s)}
              onEdit={() => {
                if (s.kind === 'NOTE') setNoteDialog({ mode: 'edit', sheet: s })
                else setPdfEditing(s)
              }}
              onDelete={() => setConfirmDelete(s)}
            />
          ))}
        </div>
      )}

      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} onCreate={createSheet.mutate} pending={createSheet.isPending} />
      <NoteDialog dialog={noteDialog} onClose={() => setNoteDialog(null)} onCreate={createSheet.mutate} onUpdate={updateSheet.mutate} pending={createSheet.isPending || updateSheet.isPending} />
      <PdfEditDialog sheet={pdfEditing} onClose={() => setPdfEditing(null)} onUpdate={updateSheet.mutate} pending={updateSheet.isPending} />

      {/* Note viewer */}
      <Dialog open={!!viewing} onOpenChange={(v) => !v && setViewing(null)}>
        <DialogContent className="sm:max-w-2xl">
          {viewing ? (
            <>
              <DialogHeader>
                <div className="flex items-start justify-between gap-3 pr-6">
                  <div className="min-w-0">
                    <DialogTitle className="text-left">{viewing.title}</DialogTitle>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <SubjectChip subject={viewing.subject} />
                      {viewing.chapter ? <span>{viewing.chapter}</span> : null}
                      <span>· updated {fmtDate(viewing.updatedAt)}</span>
                    </div>
                  </div>
                </div>
                <DialogDescription className="sr-only">Short note content</DialogDescription>
              </DialogHeader>
              <div className="max-h-[55vh] overflow-y-auto rounded-lg border bg-secondary/20 p-4">
                <NoteContent text={viewing.noteContent ?? ''} />
              </div>
              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    const s = viewing
                    setViewing(null)
                    setNoteDialog({ mode: 'edit', sheet: s })
                  }}
                  className="gap-1.5"
                >
                  <NotebookPen className="size-4" /> Edit note
                </Button>
                <Button variant="secondary" onClick={() => setViewing(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(v) => !v && setConfirmDelete(null)}
        title={confirmDelete?.kind === 'PDF' ? 'Delete this PDF?' : 'Delete this note?'}
        description={`"${confirmDelete?.title ?? ''}" will be permanently removed${confirmDelete?.kind === 'PDF' ? ' (the stored file is deleted too)' : ''}.`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (confirmDelete) deleteSheet.mutate(confirmDelete.id)
          setConfirmDelete(null)
        }}
      />
    </div>
  )
}

/* ---------------- card ---------------- */

function SheetCard({
  sheet,
  onView,
  onEdit,
  onDelete,
}: {
  sheet: Sheet
  onView: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const fileUrl = `/api/sheets/${sheet.id}/file`
  const isPdf = sheet.kind === 'PDF'
  const preview = isPdf ? sheet.description : (sheet.noteContent ?? '').slice(0, 220)
  return (
    <div className="group flex flex-col rounded-xl border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-shadow hover:shadow-[0_4px_16px_rgba(0,0,0,0.10)]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-lg border',
                isPdf ? 'border-rose-500/25 bg-rose-500/10 text-rose-500' : 'border-amber-500/25 bg-amber-500/10 text-amber-500'
              )}
              aria-hidden
            >
              {isPdf ? <FileText className="size-3.5" /> : <NotebookPen className="size-3.5" />}
            </span>
            <p className="min-w-0 truncate text-[13px] font-semibold leading-snug">{sheet.title}</p>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <SubjectChip subject={sheet.subject} />
            {sheet.chapter ? <span className="truncate">{sheet.chapter}</span> : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            onClick={onEdit}
            className="rounded-md p-1.5 text-muted-foreground/60 transition-colors hover:bg-accent hover:text-foreground"
            aria-label={`Edit ${sheet.title}`}
          >
            <Pencil className="size-3.5" />
          </button>
          <button
            onClick={onDelete}
            className="rounded-md p-1.5 text-muted-foreground/60 transition-colors hover:bg-destructive/10 hover:text-destructive"
            aria-label={`Delete ${sheet.title}`}
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      {preview ? <p className="mt-2 line-clamp-2 flex-1 text-[11px] leading-relaxed text-muted-foreground">{preview}</p> : <div className="flex-1" />}

      <div className="mt-3 flex items-center justify-between border-t pt-2.5">
        <p className="truncate text-[10px] text-muted-foreground">
          {isPdf ? `${fmtBytes(sheet.sizeBytes)} · added ${fmtDate(sheet.createdAt)}` : `updated ${fmtDate(sheet.updatedAt)}`}
        </p>
        {isPdf ? (
          <div className="flex shrink-0 items-center gap-1">
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors hover:bg-accent"
              aria-label={`Open ${sheet.title} in a new tab`}
            >
              Open <ExternalLink className="size-3" />
            </a>
            <a
              href={`${fileUrl}?download=1`}
              className="flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors hover:bg-accent"
              aria-label={`Download ${sheet.title}`}
            >
              <Download className="size-3" />
            </a>
          </div>
        ) : (
          <Button variant="outline" size="sm" className="h-7 gap-1.5 px-2 text-[11px]" onClick={onView}>
            <Eye className="size-3" /> Read
          </Button>
        )}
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
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onCreate: (payload: FormData) => void
  pending: boolean
}) {
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState<SheetSubject>('PHYSICS')
  const [chapter, setChapter] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const reset = () => {
    setFile(null)
    setTitle('')
    setSubject('PHYSICS')
    setChapter('')
    setDescription('')
    setError('')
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
    fd.append('chapter', chapter)
    fd.append('description', description.trim())
    onCreate(fd)
    onOpenChange(false)
    reset()
  }

  const options = chapterOptions(subject)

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
          <DialogTitle>Upload a formula sheet</DialogTitle>
          <DialogDescription>PDFs are stored in your database. Open them in a new tab or download them anytime.</DialogDescription>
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
                <FileText className="size-4 shrink-0 text-rose-500" />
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
            <Label htmlFor="sheet-title">Title</Label>
            <Input id="sheet-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Rotational Mechanics — Formula Sheet" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select value={subject} onValueChange={(v) => { setSubject(v as SheetSubject); setChapter('') }}>
                <SelectTrigger aria-label="Subject"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[...SUBJECTS, 'GENERAL' as const].map((s) => (
                    <SelectItem key={s} value={s}>{subjectMeta(s as SheetSubject).label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Chapter</Label>
              <Select value={chapter || 'NONE'} onValueChange={(v) => setChapter(v === 'NONE' ? '' : v)}>
                <SelectTrigger aria-label="Chapter"><SelectValue placeholder="Optional" /></SelectTrigger>
                <SelectContent className="max-h-64">{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sheet-desc">Description</Label>
            <Input id="sheet-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional — what this sheet covers" />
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

/* ---------------- note create/edit dialog ---------------- */

function NoteDialog({
  dialog,
  onClose,
  onCreate,
  onUpdate,
  pending,
}: {
  dialog: { mode: 'create' } | { mode: 'edit'; sheet: Sheet } | null
  onClose: () => void
  onCreate: (payload: Record<string, unknown>) => void
  onUpdate: (payload: { id: string } & Record<string, unknown>) => void
  pending: boolean
}) {
  const editing = dialog?.mode === 'edit' ? dialog.sheet : null
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState<SheetSubject>('GENERAL')
  const [chapter, setChapter] = useState('')
  const [content, setContent] = useState('')

  // sync form when opening for edit / create
  const [lastKey, setLastKey] = useState<string | null>(null)
  const openKey = dialog ? (editing ? editing.id : 'create') : null
  if (openKey !== lastKey) {
    setLastKey(openKey)
    if (editing) {
      setTitle(editing.title)
      setSubject(editing.subject)
      setChapter(editing.chapter ?? '')
      setContent(editing.noteContent ?? '')
    } else {
      setTitle('')
      setSubject('GENERAL')
      setChapter('')
      setContent('')
    }
  }

  const options = chapterOptions(subject, editing?.chapter)

  const submit = () => {
    const payload = { title: title.trim(), subject, chapter: chapter || null, noteContent: content.trim() }
    if (editing) onUpdate({ id: editing.id, ...payload })
    else onCreate(payload)
    onClose()
  }

  return (
    <Dialog open={!!dialog} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{editing ? 'Edit note' : 'New short note'}</DialogTitle>
          <DialogDescription>
            Plain text with light formatting. Wrap math in <code className="rounded bg-secondary px-1">$…$</code> for LaTeX — e.g. $E = mc^2$.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="note-title">Title</Label>
            <Input id="note-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Rotational Mechanics — must-remember results" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select value={subject} onValueChange={(v) => { setSubject(v as SheetSubject); setChapter('') }}>
                <SelectTrigger aria-label="Subject"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[...SUBJECTS, 'GENERAL' as const].map((s) => (
                    <SelectItem key={s} value={s}>{subjectMeta(s as SheetSubject).label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Chapter</Label>
              <Select value={chapter || 'NONE'} onValueChange={(v) => setChapter(v === 'NONE' ? '' : v)}>
                <SelectTrigger aria-label="Chapter"><SelectValue placeholder="Optional" /></SelectTrigger>
                <SelectContent className="max-h-64">{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="note-content">Content</Label>
            <Textarea
              id="note-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={'Key points, one idea per line.\n\nInline math like $\\vec{\\tau} = \\frac{d\\vec{L}}{dt}$ renders automatically.'}
              className="min-h-[200px] font-mono text-[13px]"
            />
            <p className="text-[10px] text-muted-foreground">{content.length.toLocaleString()} / 60,000 characters</p>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={!title.trim() || !content.trim() || pending} className="gap-1.5">
            <NotebookPen className="size-4" /> {pending ? 'Saving…' : editing ? 'Save changes' : 'Save note'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------------- pdf details dialog ---------------- */

function PdfEditDialog({
  sheet,
  onClose,
  onUpdate,
  pending,
}: {
  sheet: Sheet | null
  onClose: () => void
  onUpdate: (payload: { id: string } & Record<string, unknown>) => void
  pending: boolean
}) {
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState<SheetSubject>('PHYSICS')
  const [chapter, setChapter] = useState('')
  const [description, setDescription] = useState('')

  const [lastKey, setLastKey] = useState<string | null>(null)
  const openKey = sheet?.id ?? null
  if (openKey !== lastKey) {
    setLastKey(openKey)
    if (sheet) {
      setTitle(sheet.title)
      setSubject(sheet.subject)
      setChapter(sheet.chapter ?? '')
      setDescription(sheet.description ?? '')
    }
  }

  const options = chapterOptions(subject, sheet?.chapter)

  const submit = () => {
    if (!sheet) return
    onUpdate({ id: sheet.id, title: title.trim(), subject, chapter: chapter || null, description: description.trim() })
    onClose()
  }

  return (
    <Dialog open={!!sheet} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit sheet details</DialogTitle>
          <DialogDescription>
            {sheet?.fileName ? `File: ${sheet.fileName} · ${fmtBytes(sheet.sizeBytes ?? 0)}` : ''} To replace the file itself, delete this sheet and upload the new version.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="pdf-title">Title</Label>
            <Input id="pdf-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select value={subject} onValueChange={(v) => { setSubject(v as SheetSubject); setChapter('') }}>
                <SelectTrigger aria-label="Subject"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[...SUBJECTS, 'GENERAL' as const].map((s) => (
                    <SelectItem key={s} value={s}>{subjectMeta(s as SheetSubject).label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Chapter</Label>
              <Select value={chapter || 'NONE'} onValueChange={(v) => setChapter(v === 'NONE' ? '' : v)}>
                <SelectTrigger aria-label="Chapter"><SelectValue placeholder="Optional" /></SelectTrigger>
                <SelectContent className="max-h-64">{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pdf-desc">Description</Label>
            <Input id="pdf-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional — what this sheet covers" />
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
