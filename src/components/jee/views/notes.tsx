'use client'

import { useMemo, useState } from 'react'
import { useSheets, useCreateSheet, useUpdateSheet, useDeleteSheet, useProfile } from '@/hooks/use-data'
import { SUBJECTS } from '@/lib/chapters'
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
import { ALL_SUBJECT_FILTERS, SearchBox, SubjectChip, UploadDialog, PdfEditDialog, PrivateChip, chapterOptions, subjectMeta, fmtBytes } from '@/components/jee/views/sheets-shared'
import {
  Search,
  FileText,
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

const SUBJECT_ORDER: Record<SheetSubject, number> = { PHYSICS: 0, CHEMISTRY: 1, MATHEMATICS: 2, GENERAL: 3 }

type SubjectFilter = 'ALL' | SheetSubject
type NoteTypeFilter = 'ALL' | 'PDF' | 'WRITTEN'

const TYPE_FILTERS: Array<{ id: NoteTypeFilter; label: string; icon?: React.ComponentType<{ className?: string }> }> = [
  { id: 'ALL', label: 'All' },
  { id: 'PDF', label: 'PDFs', icon: FileText },
  { id: 'WRITTEN', label: 'Written', icon: NotebookPen },
]

/** A note is PDF-backed when it carries stored file bytes (surfaced via fileName). */
function isFileNote(s: Sheet | null): boolean {
  return !!s && !!s.fileName && s.sizeBytes > 0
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

export function NotesView() {
  const { data, isLoading } = useSheets()
  const { data: profile } = useProfile()
  const isAdmin = profile?.role === 'ADMIN'
  const myId = profile?.id
  const sheets = data?.sheets ?? []
  const notes = useMemo(() => sheets.filter((s) => s.kind === 'NOTE'), [sheets])
  const createSheet = useCreateSheet()
  const updateSheet = useUpdateSheet()
  const deleteSheet = useDeleteSheet()

  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>('ALL')
  const [typeFilter, setTypeFilter] = useState<NoteTypeFilter>('ALL')
  const [query, setQuery] = useState('')

  // dialogs
  const [uploadOpen, setUploadOpen] = useState(false)
  const [noteDialog, setNoteDialog] = useState<{ mode: 'create' } | { mode: 'edit'; sheet: Sheet } | null>(null)
  const [pdfEditing, setPdfEditing] = useState<Sheet | null>(null)
  const [viewing, setViewing] = useState<Sheet | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Sheet | null>(null)

  // Private uploads: a regular user's own note is visible only to them.
  const isMine = (s: Sheet) => !!s.uploaderId && s.uploaderId === myId
  const canManage = (s: Sheet) => isAdmin || isMine(s)

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return notes
      .filter((s) => {
        if (subjectFilter !== 'ALL' && s.subject !== subjectFilter) return false
        if (typeFilter === 'PDF' && !isFileNote(s)) return false
        if (typeFilter === 'WRITTEN' && isFileNote(s)) return false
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
          (isFileNote(a) === isFileNote(b) ? a.title.localeCompare(b.title) : isFileNote(a) ? -1 : 1)
      )
  }, [notes, subjectFilter, typeFilter, query])

  const pdfNoteCount = notes.filter(isFileNote).length
  const writtenCount = notes.length - pdfNoteCount
  const pdfBytes = notes.filter(isFileNote).reduce((acc, s) => acc + s.sizeBytes, 0)
  const chaptersTagged = new Set(notes.map((s) => s.chapter).filter(Boolean)).size

  return (
    <div className="space-y-4">
      <PageHeader
        title="Short Notes"
        subtitle={
          isAdmin
            ? 'Quick-revision short notes — your uploads are published to every user of the library.'
            : 'Quick-revision short notes with LaTeX support — your notes stay private to your account; shared notes come from admins.'
        }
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
        <StatCard label="Short notes" value={notes.length} icon={NotebookPen} iconClass="text-amber-500 border-amber-500/25 bg-amber-500/10" sub="PDFs and written notes" />
        <StatCard label="PDF notes" value={pdfNoteCount} icon={FileText} iconClass="text-rose-500 border-rose-500/25 bg-rose-500/10" sub="Open in a new tab or download" />
        <StatCard label="Written notes" value={writtenCount} icon={HardDrive} iconClass="text-emerald-500 border-emerald-500/25 bg-emerald-500/10" sub="With LaTeX support" />
        <StatCard label="Chapters tagged" value={chaptersTagged} icon={MapPin} iconClass="text-sky-500 border-sky-500/25 bg-sky-500/10" sub={pdfBytes > 0 ? `${(pdfBytes / (1024 * 1024)).toFixed(1)} MB of PDFs` : 'Across all notes'} />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchBox value={query} onChange={setQuery} placeholder="Search notes, chapters, file names…" ariaLabel="Search short notes" />
        <div className="flex items-center gap-1.5">
          {TYPE_FILTERS.map((k) => (
            <button
              key={k.id}
              onClick={() => setTypeFilter(k.id)}
              className={cn(
                'flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors',
                typeFilter === k.id ? 'border-primary/40 bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              )}
            >
              {k.icon ? <k.icon className="size-3" /> : null} {k.label}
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
              <span className="tabular ml-1.5 text-[10px] opacity-70">{notes.filter((x) => x.subject === s.id).length}</span>
            ) : null}
          </button>
        ))}
        {!isLoading && notes.length > 0 && shown.length !== notes.length ? (
          <span className="ml-auto text-xs text-muted-foreground">
            {shown.length} of {notes.length} shown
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
      ) : notes.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title="No short notes yet"
          description="Upload a short notes PDF, or write a quick revision note — your notes are private to your account and stored safely in your database."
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
                setTypeFilter('ALL')
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((s) => (
            <NoteCard
              key={s.id}
              sheet={s}
              canEdit={canManage(s)}
              privateToYou={!isAdmin && isMine(s)}
              onView={() => setViewing(s)}
              onEdit={() => {
                if (isFileNote(s)) setPdfEditing(s)
                else setNoteDialog({ mode: 'edit', sheet: s })
              }}
              onDelete={() => setConfirmDelete(s)}
            />
          ))}
        </div>
      )}

      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} onCreate={createSheet.mutate} pending={createSheet.isPending} kind="NOTE" isAdmin={isAdmin} />
      <NoteDialog dialog={noteDialog} onClose={() => setNoteDialog(null)} onCreate={createSheet.mutate} onUpdate={updateSheet.mutate} pending={createSheet.isPending || updateSheet.isPending} />
      <PdfEditDialog sheet={pdfEditing} onClose={() => setPdfEditing(null)} onUpdate={updateSheet.mutate} pending={updateSheet.isPending} noun="note" />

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
                      {!isAdmin && isMine(viewing) ? <PrivateChip /> : null}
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
                {canManage(viewing) ? (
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
                ) : null}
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
        title={
          isAdmin
            ? 'Delete for everyone?'
            : confirmDelete && isMine(confirmDelete)
              ? 'Delete your note?'
              : 'Remove from your library?'
        }
        description={
          isAdmin
            ? `"${confirmDelete?.title ?? ''}" will be permanently deleted for ALL users${isFileNote(confirmDelete) ? ' (the stored file is deleted too)' : ''}. This cannot be undone.`
            : confirmDelete && isMine(confirmDelete)
              ? `"${confirmDelete?.title ?? ''}" was visible only to you — it will be permanently deleted${isFileNote(confirmDelete) ? ' (the stored file is deleted too)' : ''}. This cannot be undone.`
              : `"${confirmDelete?.title ?? ''}" will disappear from YOUR library only — other users still see it. Only an admin can delete it for everyone.`
        }
        confirmLabel={isAdmin ? 'Delete for all' : confirmDelete && isMine(confirmDelete) ? 'Delete' : 'Remove for me'}
        onConfirm={() => {
          if (confirmDelete) deleteSheet.mutate(confirmDelete.id)
          setConfirmDelete(null)
        }}
      />
    </div>
  )
}

/* ---------------- card ---------------- */

function NoteCard({
  sheet,
  canEdit,
  privateToYou,
  onView,
  onEdit,
  onDelete,
}: {
  sheet: Sheet
  canEdit: boolean
  privateToYou: boolean
  onView: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const fileUrl = `/api/sheets/${sheet.id}/file`
  const fileNote = isFileNote(sheet)
  const preview = fileNote ? sheet.description : (sheet.noteContent ?? '').slice(0, 220)
  return (
    <div className="group flex flex-col rounded-xl border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-shadow hover:shadow-[0_4px_16px_rgba(0,0,0,0.10)]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-lg border',
                fileNote ? 'border-rose-500/25 bg-rose-500/10 text-rose-500' : 'border-amber-500/25 bg-amber-500/10 text-amber-500'
              )}
              aria-hidden
            >
              {fileNote ? <FileText className="size-3.5" /> : <NotebookPen className="size-3.5" />}
            </span>
            <p className="min-w-0 truncate text-[13px] font-semibold leading-snug">{sheet.title}</p>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <SubjectChip subject={sheet.subject} />
            {sheet.chapter ? <span className="truncate">{sheet.chapter}</span> : null}
            {privateToYou ? <PrivateChip /> : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {canEdit ? (
            <button
              onClick={onEdit}
              className="rounded-md p-1.5 text-muted-foreground/60 transition-colors hover:bg-accent hover:text-foreground"
              aria-label={`Edit ${sheet.title}`}
            >
              <Pencil className="size-3.5" />
            </button>
          ) : null}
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
          {fileNote ? `${fmtBytes(sheet.sizeBytes)} · added ${fmtDate(sheet.createdAt)}` : `updated ${fmtDate(sheet.updatedAt)}`}
        </p>
        {fileNote ? (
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
