'use client'

import { useRef, useState } from 'react'
import { CHAPTERS, SUBJECTS, SUBJECT_META } from '@/lib/chapters'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { Sheet, SheetSubject } from '@/lib/types'
import { Search, FileText, Lock, Upload, X } from 'lucide-react'

const MAX_PDF_MB = 50

export type SubjectFilter = 'ALL' | SheetSubject
export type ChapterOption = { value: string; label: string }

const GENERAL_META = {
  bg: 'bg-slate-500/10',
  text: 'text-slate-600 dark:text-slate-400',
  border: 'border-slate-500/25',
  solid: 'bg-slate-400',
  label: 'General',
}

export const ALL_SUBJECT_FILTERS: Array<{ id: SubjectFilter; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'PHYSICS', label: 'Physics' },
  { id: 'CHEMISTRY', label: 'Chemistry' },
  { id: 'MATHEMATICS', label: 'Maths' },
  { id: 'GENERAL', label: 'General' },
]

export function subjectMeta(subject: SheetSubject) {
  return subject === 'GENERAL' ? GENERAL_META : SUBJECT_META[subject]
}

/** Subject chip that also handles the GENERAL subject (SUBJECT_META has no entry for it). */
export function SubjectChip({ subject }: { subject: SheetSubject }) {
  const meta = subjectMeta(subject)
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[10px] font-medium', meta.bg, meta.text, meta.border)}>
      <span className={cn('size-1.5 rounded-full', meta.solid)} />
      {meta.label}
    </span>
  )
}

/** Badge for a file that is visible only to the current user (their own, non-admin upload). */
export function PrivateChip() {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-muted-foreground/25 bg-muted/60 px-1.5 py-px text-[10px] font-medium text-muted-foreground"
      title="Only you can see this file"
    >
      <Lock className="size-2.5" aria-hidden />
      Private
    </span>
  )
}

export function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

export function chapterOptions(subject: SheetSubject, current?: string | null): ChapterOption[] {
  const options: ChapterOption[] = [{ value: 'NONE', label: 'Whole syllabus / general' }]
  const list = subject === 'GENERAL' ? [] : (CHAPTERS[subject] ?? [])
  for (const c of list) options.push({ value: c, label: c })
  // keep an existing tag selectable even if it is not in the canon list
  if (current && !options.some((o) => o.value === current)) options.push({ value: current, label: current })
  return options
}

/* ---------------- PDF upload dialog (shared by Sheets and Short Notes) ---------------- */

export function UploadDialog({
  open,
  onOpenChange,
  onCreate,
  pending,
  kind,
  isAdmin = false,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onCreate: (payload: FormData) => void
  pending: boolean
  kind: 'PDF' | 'NOTE'
  isAdmin?: boolean
}) {
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState<SheetSubject>('PHYSICS')
  const [chapter, setChapter] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const isNotes = kind === 'NOTE'
  const noun = isNotes ? 'short notes PDF' : 'formula sheet'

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
    fd.append('kind', kind)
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
          <DialogTitle>{isNotes ? 'Upload a short notes PDF' : 'Upload a formula sheet'}</DialogTitle>
          <DialogDescription>
            {isAdmin
              ? "PDFs are stored in your database and published to every user's library (you are an admin). Open them in a new tab or download them anytime."
              : 'PDFs are stored in your database and stay private to your account — other users cannot see them. Open them in a new tab or download them anytime.'}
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
            <Input id="sheet-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={isNotes ? 'e.g. Thermodynamics — Short Notes' : 'e.g. Rotational Mechanics — Formula Sheet'} />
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
            <Input id="sheet-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder={`Optional — what this ${noun} covers`} />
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

/* ---------------- PDF details dialog (shared) ---------------- */

export function PdfEditDialog({
  sheet,
  onClose,
  onUpdate,
  pending,
  noun = 'sheet',
}: {
  sheet: Sheet | null
  onClose: () => void
  onUpdate: (payload: { id: string } & Record<string, unknown>) => void
  pending: boolean
  noun?: 'sheet' | 'note'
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
          <DialogTitle>Edit {noun} details</DialogTitle>
          <DialogDescription>
            {sheet?.fileName ? `File: ${sheet.fileName} · ${fmtBytes(sheet.sizeBytes ?? 0)}` : ''} To replace the file itself, delete this {noun} and upload the new version.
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
            <Input id="pdf-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional — what it covers" />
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

/* ---------------- search box (shared) ---------------- */

export function SearchBox({
  value,
  onChange,
  placeholder,
  ariaLabel,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  ariaLabel: string
}) {
  return (
    <div className="relative flex-1">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-9" aria-label={ariaLabel} />
      {value && (
        <button onClick={() => onChange('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground">
          Clear
        </button>
      )}
    </div>
  )
}
