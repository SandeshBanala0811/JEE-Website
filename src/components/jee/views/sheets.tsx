'use client'

import { useMemo, useState } from 'react'
import { useSheets, useCreateSheet, useUpdateSheet, useDeleteSheet, useProfile } from '@/hooks/use-data'
import { PageHeader, EmptyState, BlockSkeleton, StatCard, ConfirmDialog, fmtDate } from '@/components/jee/primitives'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Sheet, SheetSubject } from '@/lib/types'
import { ALL_SUBJECT_FILTERS, SearchBox, SubjectChip, UploadDialog, PdfEditDialog, PrivateChip, fmtBytes, type SubjectFilter } from '@/components/jee/views/sheets-shared'
import {
  FileText,
  FileStack,
  ExternalLink,
  Download,
  Upload,
  Plus,
  HardDrive,
  MapPin,
  Pencil,
  X,
} from 'lucide-react'

const SUBJECT_ORDER: Record<SheetSubject, number> = { PHYSICS: 0, CHEMISTRY: 1, MATHEMATICS: 2, GENERAL: 3 }

export function SheetsView() {
  const { data, isLoading } = useSheets()
  const { data: profile } = useProfile()
  const isAdmin = profile?.role === 'ADMIN'
  const myId = profile?.id
  const sheets = data?.sheets ?? []
  const pdfs = useMemo(() => sheets.filter((s) => s.kind === 'PDF'), [sheets])
  const createSheet = useCreateSheet()
  const updateSheet = useUpdateSheet()
  const deleteSheet = useDeleteSheet()

  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>('ALL')
  const [query, setQuery] = useState('')

  // dialogs
  const [uploadOpen, setUploadOpen] = useState(false)
  const [pdfEditing, setPdfEditing] = useState<Sheet | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Sheet | null>(null)

  // Private uploads: a regular user's own upload is visible only to them.
  const isMine = (s: Sheet) => !!s.uploaderId && s.uploaderId === myId
  const canManage = (s: Sheet) => isAdmin || isMine(s)

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return pdfs
      .filter((s) => {
        if (subjectFilter !== 'ALL' && s.subject !== subjectFilter) return false
        if (!q) return true
        return (
          s.title.toLowerCase().includes(q) ||
          (s.chapter ?? '').toLowerCase().includes(q) ||
          (s.description ?? '').toLowerCase().includes(q) ||
          (s.fileName ?? '').toLowerCase().includes(q)
        )
      })
      .sort((a, b) => SUBJECT_ORDER[a.subject] - SUBJECT_ORDER[b.subject] || a.title.localeCompare(b.title))
  }, [pdfs, subjectFilter, query])

  const totalBytes = pdfs.reduce((acc, s) => acc + s.sizeBytes, 0)
  const chaptersTagged = new Set(pdfs.map((s) => s.chapter).filter(Boolean)).size
  const subjectsCovered = new Set(pdfs.map((s) => s.subject).filter((x) => x !== 'GENERAL')).size

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sheets"
        subtitle={
          isAdmin
            ? 'Formula sheets and booklets — your uploads are published to every user of the library.'
            : 'Formula sheets and booklets — your uploads stay private to your account; shared sheets come from admins.'
        }
        actions={
          <Button onClick={() => setUploadOpen(true)} className="gap-1.5">
            <Upload className="size-4" /> Upload PDF
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Formula sheets" value={pdfs.length} suffix="PDFs" icon={FileStack} iconClass="text-rose-500 border-rose-500/25 bg-rose-500/10" sub="Open in a new tab or download" />
        <StatCard label="Library size" value={totalBytes > 0 ? (totalBytes / (1024 * 1024)).toFixed(1) : '0'} suffix="MB" icon={HardDrive} iconClass="text-emerald-500 border-emerald-500/25 bg-emerald-500/10" />
        <StatCard label="Chapters tagged" value={chaptersTagged} icon={MapPin} iconClass="text-sky-500 border-sky-500/25 bg-sky-500/10" sub="Across all sheets" />
        <StatCard label="Subjects covered" value={subjectsCovered} icon={FileText} iconClass="text-amber-500 border-amber-500/25 bg-amber-500/10" sub="Physics · Chemistry · Maths" />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchBox value={query} onChange={setQuery} placeholder="Search sheets, chapters, file names…" ariaLabel="Search sheets" />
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
              <span className="tabular ml-1.5 text-[10px] opacity-70">{pdfs.filter((x) => x.subject === s.id).length}</span>
            ) : null}
          </button>
        ))}
        {!isLoading && pdfs.length > 0 && shown.length !== pdfs.length ? (
          <span className="ml-auto text-xs text-muted-foreground">
            {shown.length} of {pdfs.length} shown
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
      ) : pdfs.length === 0 ? (
        <EmptyState
          icon={FileStack}
          title="No sheets yet"
          description="Upload your first formula sheet PDF — it will be stored safely in your database, ready to open or download."
          action={
            <Button size="sm" onClick={() => setUploadOpen(true)} className="gap-1.5">
              <Plus className="size-3.5" /> Upload PDF
            </Button>
          }
        />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nothing matches"
          description="Try a different keyword, or reset the subject filter."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery('')
                setSubjectFilter('ALL')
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
              canEdit={canManage(s)}
              privateToYou={!isAdmin && isMine(s)}
              onEdit={() => setPdfEditing(s)}
              onDelete={() => setConfirmDelete(s)}
            />
          ))}
        </div>
      )}

      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} onCreate={createSheet.mutate} pending={createSheet.isPending} kind="PDF" isAdmin={isAdmin} />
      <PdfEditDialog sheet={pdfEditing} onClose={() => setPdfEditing(null)} onUpdate={updateSheet.mutate} pending={updateSheet.isPending} noun="sheet" />

      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(v) => !v && setConfirmDelete(null)}
        title={
          isAdmin
            ? 'Delete for everyone?'
            : confirmDelete && isMine(confirmDelete)
              ? 'Delete your upload?'
              : 'Remove from your library?'
        }
        description={
          isAdmin
            ? `"${confirmDelete?.title ?? ''}" will be permanently deleted for ALL users (the stored file too). This cannot be undone.`
            : confirmDelete && isMine(confirmDelete)
              ? `"${confirmDelete?.title ?? ''}" was visible only to you — it will be permanently deleted (the stored file too). This cannot be undone.`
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

function SheetCard({
  sheet,
  canEdit,
  privateToYou,
  onEdit,
  onDelete,
}: {
  sheet: Sheet
  canEdit: boolean
  privateToYou: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const fileUrl = `/api/sheets/${sheet.id}/file`
  return (
    <div className="group flex flex-col rounded-xl border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-shadow hover:shadow-[0_4px_16px_rgba(0,0,0,0.10)]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-500'
              )}
              aria-hidden
            >
              <FileText className="size-3.5" />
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

      {sheet.description ? <p className="mt-2 line-clamp-2 flex-1 text-[11px] leading-relaxed text-muted-foreground">{sheet.description}</p> : <div className="flex-1" />}

      <div className="mt-3 flex items-center justify-between border-t pt-2.5">
        <p className="truncate text-[10px] text-muted-foreground">
          {`${fmtBytes(sheet.sizeBytes)} · added ${fmtDate(sheet.createdAt)}`}
        </p>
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
      </div>
    </div>
  )
}
