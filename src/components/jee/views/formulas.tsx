'use client'

import { useEffect, useMemo, useState } from 'react'
import { useFormulas, useFormulaState, useCollections, useCreateCollection, useDeleteCollection, useCollectionFormula } from '@/hooks/use-data'
import { SUBJECT_META, SUBJECTS } from '@/lib/chapters'
import { chapterPdfs, hasDedicatedSheet } from '@/lib/chapter-pdfs'
import { Latex } from '@/components/jee/latex'
import { PageHeader, EmptyState, BlockSkeleton, StatCard } from '@/components/jee/primitives'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import {
  Search,
  Star,
  CheckCircle2,
  Plus,
  BookMarked,
  Layers,
  Trash2,
  Sparkles,
  BookmarkCheck,
  ListChecks,
  FlaskConical,
  FileText,
  BookOpen,
  ExternalLink,
  ChevronLeft,
} from 'lucide-react'
import type { Formula } from '@/lib/types'

type Subject = (typeof SUBJECTS)[number]
type Filter = 'all' | 'bookmarked' | 'unrevised'

export function FormulaHubView() {
  const { data, isLoading } = useFormulas()
  const formulas = data?.formulas ?? []
  const state = useFormulaState()
  const collections = useCollections()
  const createCollection = useCreateCollection()
  const deleteCollection = useDeleteCollection()
  const colFormula = useCollectionFormula()

  const [subject, setSubject] = useState<Subject>('PHYSICS')
  const [chapter, setChapter] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [collectionsOpen, setCollectionsOpen] = useState(false)
  const [newColName, setNewColName] = useState('')
  const [addToFormula, setAddToFormula] = useState<Formula | null>(null)
  const [viewMode, setViewMode] = useState<'pdf' | 'cards'>('pdf')
  const [pdfIdx, setPdfIdx] = useState(0)
  const [pdfLoading, setPdfLoading] = useState(true)

  const chapters = useMemo(() => {
    const counts = new Map<string, { total: number; bookmarked: number; revised: number }>()
    for (const f of formulas) {
      if (f.subject !== subject) continue
      const c = counts.get(f.chapter) ?? { total: 0, bookmarked: 0, revised: 0 }
      c.total += 1
      if (f.bookmarked) c.bookmarked += 1
      if (f.revised) c.revised += 1
      counts.set(f.chapter, c)
    }
    return [...counts.entries()].map(([name, c]) => ({ name, ...c }))
  }, [formulas, subject])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return formulas.filter((f) => {
      if (f.subject !== subject) return false
      if (chapter && f.chapter !== chapter) return false
      if (filter === 'bookmarked' && !f.bookmarked) return false
      if (filter === 'unrevised' && f.revised) return false
      if (!q) return true
      return (
        f.title.toLowerCase().includes(q) ||
        f.chapter.toLowerCase().includes(q) ||
        f.notes?.toLowerCase().includes(q) ||
        f.tags.includes(q) ||
        f.latex.toLowerCase().includes(q)
      )
    })
  }, [formulas, subject, chapter, filter, query])

  // global search should work across subjects — when typing, fall back to all subjects
  const searching = query.trim().length > 0
  const visibleAll = useMemo(() => {
    if (!searching) return visible
    const q = query.trim().toLowerCase()
    return formulas.filter((f) => {
      if (filter === 'bookmarked' && !f.bookmarked) return false
      if (filter === 'unrevised' && f.revised) return false
      return (
        f.title.toLowerCase().includes(q) ||
        f.chapter.toLowerCase().includes(q) ||
        f.notes?.toLowerCase().includes(q) ||
        f.tags.includes(q) ||
        f.latex.toLowerCase().includes(q)
      )
    })
  }, [searching, visible, formulas, query, filter])

  const shown = searching ? visibleAll : visible
  const subjectCounts = useMemo(
    () =>
      SUBJECTS.map((s) => ({
        subject: s,
        total: formulas.filter((f) => f.subject === s).length,
        bookmarked: formulas.filter((f) => f.subject === s && f.bookmarked).length,
        revised: formulas.filter((f) => f.subject === s && f.revised).length,
      })),
    [formulas]
  )

  const toggleBookmark = (f: Formula) => state.mutate({ formulaId: f.id, bookmarked: !f.bookmarked })
  const toggleRevised = (f: Formula) => state.mutate({ formulaId: f.id, revised: !f.revised })

  const colsFor = (formulaId: string) =>
    (collections.data ?? []).filter((c) => c.items.some((i) => i.formulaId === formulaId))

  const openChapter = (name: string | null) => {
    setChapter(name)
    setPdfIdx(0)
    setViewMode('pdf')
    setPdfLoading(true)
  }
  const openFromCard = (f: Formula) => {
    setSubject(f.subject)
    openChapter(f.chapter)
  }

  const pdfs = useMemo(() => (chapter ? chapterPdfs(subject, chapter) : []), [subject, chapter])
  const activePdf = pdfs[Math.min(pdfIdx, Math.max(pdfs.length - 1, 0))]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Formula Hub"
        subtitle={`Pick a chapter to open its formula sheet right here — plus ${formulas.length} quick-reference cards with search, bookmarks and collections.`}
        actions={
          <Button variant="outline" onClick={() => setCollectionsOpen(true)} className="gap-1.5">
            <Layers className="size-4" /> Collections
            {(collections.data ?? []).length > 0 ? (
              <span className="ml-0.5 rounded-full bg-primary/15 px-1.5 text-[10px] font-semibold text-primary">
                {(collections.data ?? []).length}
              </span>
            ) : null}
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Library size" value={formulas.length} suffix="formulas" icon={FlaskConical} iconClass="text-emerald-500 border-emerald-500/25 bg-emerald-500/10" />
        <StatCard label="Bookmarked" value={formulas.filter((f) => f.bookmarked).length} icon={Star} iconClass="text-amber-500 border-amber-500/25 bg-amber-500/10" sub="Your personal favourites" />
        <StatCard label="Revised" value={formulas.filter((f) => f.revised).length} icon={CheckCircle2} iconClass="text-sky-500 border-sky-500/25 bg-sky-500/10" sub="Marked as revised" />
        <StatCard
          label="Collections"
          value={(collections.data ?? []).length}
          icon={Layers}
          iconClass="text-violet-500 border-violet-500/25 bg-violet-500/10"
          sub="Custom formula sets"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[250px_1fr]">
        {/* Chapter rail */}
        <aside className="hidden lg:block">
          <div className="sticky top-0 space-y-3">
            <div className="flex flex-col gap-1.5">
              {SUBJECTS.map((s) => {
                const meta = SUBJECT_META[s]
                const active = subject === s
                const sc = subjectCounts.find((x) => x.subject === s)
                return (
                  <button
                    key={s}
                    onClick={() => {
                      setSubject(s)
                      setChapter(null)
                    }}
                    className={cn(
                      'flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm transition-colors',
                      active ? cn(meta.bg, meta.text, meta.border, 'font-semibold') : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <span className={cn('size-2 rounded-full', meta.solid)} />
                      {meta.label}
                    </span>
                    <span className="tabular text-xs">{sc?.total}</span>
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All', icon: ListChecks },
                  { id: 'bookmarked', label: 'Starred', icon: Star },
                  { id: 'unrevised', label: 'To revise', icon: BookmarkCheck },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    'flex flex-1 items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors',
                    filter === f.id ? 'border-primary/40 bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  )}
                >
                  <f.icon className="size-3" /> {f.label}
                </button>
              ))}
            </div>

            <div className="rounded-xl border bg-card">
              <p className="border-b px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {SUBJECT_META[subject].label} chapters
              </p>
              <div className="max-h-[430px] overflow-y-auto p-1.5">
                <button
                  onClick={() => openChapter(null)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] transition-colors',
                    !chapter ? 'bg-primary/10 font-medium text-primary' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  )}
                >
                  All chapters
                  <span className="tabular text-[11px]">{subjectCounts.find((x) => x.subject === subject)?.total}</span>
                </button>
                {chapters.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => openChapter(c.name === chapter ? null : c.name)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors',
                      chapter === c.name ? 'bg-primary/10 font-medium text-primary' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    <span className="truncate">{c.name}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {hasDedicatedSheet(subject, c.name) && (
                        <FileText className="size-3 text-emerald-500/80" aria-label="Dedicated sheet available" />
                      )}
                      {c.bookmarked > 0 && <Star className="size-3 fill-amber-400 text-amber-400" />}
                      <span className="tabular text-[11px]">{c.total}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Main list */}
        <div className="min-w-0 space-y-3">
          {chapter ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card px-3 py-2">
              <button
                onClick={() => openChapter(null)}
                className="flex items-center gap-0.5 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <ChevronLeft className="size-3.5" /> All chapters
              </button>
              <h2 className="min-w-0 truncate text-sm font-semibold">{chapter}</h2>
              <div className="ml-auto flex flex-wrap items-center gap-1.5">
                {pdfs.map((p, i) => (
                  <button
                    key={`${p.url}#${p.page ?? ''}`}
                    onClick={() => {
                      setPdfIdx(i)
                      setViewMode('pdf')
                      setPdfLoading(true)
                    }}
                    className={cn(
                      'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors',
                      viewMode === 'pdf' && pdfIdx === i
                        ? 'border-primary/40 bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    {p.kind === 'sheet' ? <FileText className="size-3" /> : <BookOpen className="size-3" />}
                    {p.label}
                    {p.kind === 'booklet' && p.page ? <span className="text-[10px] opacity-70">p.{p.page}</span> : null}
                  </button>
                ))}
                <button
                  onClick={() => setViewMode('cards')}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors',
                    viewMode === 'cards'
                      ? 'border-primary/40 bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  )}
                >
                  <ListChecks className="size-3" /> Formula cards
                </button>
              </div>
            </div>
          ) : null}

          {chapter && viewMode === 'pdf' && activePdf ? (
            <div className="relative overflow-hidden rounded-xl border bg-card shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
              <div className="flex items-center justify-between gap-2 border-b bg-secondary/30 px-3 py-2">
                <p className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                  <FileText className="size-3.5 shrink-0" />
                  <span className="truncate">
                    {activePdf.label}
                    {activePdf.page ? ` · opening at page ${activePdf.page}` : ''}
                  </span>
                </p>
                <a
                  href={`${activePdf.url}${activePdf.page ? `#page=${activePdf.page}` : ''}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <ExternalLink className="size-3" /> Open in new tab
                </a>
              </div>
              <div className="relative">
                {pdfLoading ? (
                  <div className="absolute inset-0 z-10 grid place-items-center bg-card">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <FileText className="size-6 animate-pulse" />
                      <p className="text-xs">Loading sheet…</p>
                    </div>
                  </div>
                ) : null}
                <iframe
                  key={`${subject}|${chapter}|${pdfIdx}`}
                  src={`${activePdf.url}${activePdf.page ? `#page=${activePdf.page}` : ''}`}
                  title={`${chapter} — ${activePdf.label}`}
                  onLoad={() => setPdfLoading(false)}
                  className="h-[calc(100vh-250px)] min-h-[560px] w-full bg-white"
                />
              </div>
            </div>
          ) : (
          <>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search formulas, chapters, tags, symbols…"
                className="pl-9"
                aria-label="Search formulas"
              />
              {query && (
                <button onClick={() => setQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground">
                  Clear
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 lg:hidden">
              <Select
                value={subject}
                onValueChange={(v) => {
                  setSubject(v as Subject)
                  openChapter(null)
                }}
              >
                <SelectTrigger className="w-[132px]" aria-label="Subject">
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
              <Select value={chapter ?? 'ALL'} onValueChange={(v) => openChapter(v === 'ALL' ? null : v)}>
                <SelectTrigger className="w-[170px]" aria-label="Chapter">
                  <SelectValue placeholder="All chapters" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="ALL">All chapters</SelectItem>
                  {chapters.map((c) => (
                    <SelectItem key={c.name} value={c.name}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {searching && (
            <p className="text-xs text-muted-foreground">
              Searching across <strong className="text-foreground">all subjects</strong> — {shown.length} result{shown.length === 1 ? '' : 's'}
            </p>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <BlockSkeleton key={i} className="h-40" />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No formulas match"
              description="Try a different keyword — search covers titles, chapters, notes and tags. Or switch filters off."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQuery('')
                    setFilter('all')
                    setChapter(null)
                  }}
                >
                  Reset filters
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {shown.slice(0, 120).map((f, idx) => {
                const meta = SUBJECT_META[f.subject]
                return (
                  <div
                    key={f.id}
                    className="group flex flex-col rounded-xl border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-shadow hover:shadow-[0_4px_16px_rgba(0,0,0,0.10)]"
                    style={{ animationDelay: `${Math.min(idx, 12) * 20}ms` }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold leading-snug">{f.title}</p>
                        <button
                          onClick={() => openFromCard(f)}
                          title={`Open the ${f.chapter} sheet`}
                          className={cn('mt-0.5 block max-w-full truncate text-left text-[11px] hover:underline', meta.text)}
                        >
                          {f.chapter}
                          {f.kind !== 'formula' ? ` · ${f.kind}` : ''}
                        </button>
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => toggleBookmark(f)}
                              className={cn(
                                'rounded-md p-1.5 transition-colors hover:bg-accent',
                                f.bookmarked ? 'text-amber-400' : 'text-muted-foreground/50 hover:text-amber-400'
                              )}
                              aria-label={f.bookmarked ? 'Remove bookmark' : 'Bookmark formula'}
                            >
                              <Star className={cn('size-4', f.bookmarked && 'fill-amber-400')} />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>{f.bookmarked ? 'Remove bookmark' : 'Bookmark'}</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => toggleRevised(f)}
                              className={cn(
                                'rounded-md p-1.5 transition-colors hover:bg-accent',
                                f.revised ? 'text-emerald-500' : 'text-muted-foreground/50 hover:text-emerald-500'
                              )}
                              aria-label={f.revised ? 'Mark as not revised' : 'Mark as revised'}
                            >
                              <CheckCircle2 className="size-4" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>{f.revised ? 'Mark not revised' : 'Mark revised'}</TooltipContent>
                        </Tooltip>
                      </div>
                    </div>

                    <div className="mt-2.5 min-h-[52px] flex-1 overflow-x-auto rounded-lg border bg-secondary/30 px-3 py-2">
                      <Latex tex={f.latex} />
                    </div>

                    {f.notes ? <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">{f.notes}</p> : null}

                    <div className="mt-2.5 flex items-center justify-between border-t pt-2.5">
                      <div className="flex min-w-0 flex-wrap gap-1">
                        {f.tags
                          .split(',')
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((t) => (
                            <span key={t} className="rounded-full bg-secondary/70 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                              {t}
                            </span>
                          ))}
                        {f.kind !== 'formula' && f.kind !== 'constant' ? (
                          <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-medium', meta.bg, meta.text)}>
                            {f.kind === 'reaction' ? 'reaction' : f.kind === 'fact' ? 'fact' : f.kind}
                          </span>
                        ) : null}
                      </div>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => setAddToFormula(f)}
                            className="rounded-md p-1.5 text-muted-foreground/50 opacity-0 transition-all hover:bg-accent hover:text-foreground group-hover:opacity-100"
                            aria-label="Add to collection"
                          >
                            <Plus className="size-4" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>Add to collection</TooltipContent>
                      </Tooltip>
                    </div>
                    {colsFor(f.id).length > 0 ? (
                      <p className="mt-1.5 truncate text-[10px] text-muted-foreground">
                        <Layers className="mr-0.5 inline size-2.5" />
                        in {colsFor(f.id).map((c) => c.name).join(', ')}
                      </p>
                    ) : null}
                  </div>
                )
              })}
            </div>
          )}
          {!searching && shown.length > 120 && (
            <p className="text-center text-xs text-muted-foreground">Showing first 120 — refine your search or pick a chapter to see more.</p>
          )}
          </>
          )}
        </div>
      </div>

      {/* Collections manager */}
      <Dialog open={collectionsOpen} onOpenChange={setCollectionsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Your collections</DialogTitle>
            <DialogDescription>Group formulas into custom sets — perfect for last-day revision sprints.</DialogDescription>
          </DialogHeader>
          <div className="max-h-[320px] space-y-2 overflow-y-auto">
            {(collections.data ?? []).length === 0 ? (
              <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                No collections yet. Create one below, then use the + button on any formula card.
              </p>
            ) : (
              (collections.data ?? []).map((c) => (
                <div key={c.id} className="flex items-center gap-2 rounded-lg border px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{c.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {c.items.length} formulas{c.description ? ` · ${c.description}` : ''}
                    </p>
                  </div>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => deleteCollection.mutate(c.id)}
                        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Delete collection ${c.name}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>Delete collection</TooltipContent>
                  </Tooltip>
                </div>
              ))
            )}
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <Input
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="New collection name…"
              className="flex-1"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newColName.trim()) {
                  createCollection.mutate({ name: newColName.trim() })
                  setNewColName('')
                }
              }}
            />
            <Button
              disabled={!newColName.trim() || createCollection.isPending}
              onClick={() => {
                createCollection.mutate({ name: newColName.trim() }, { onSuccess: () => setNewColName('') })
              }}
              className="gap-1.5"
            >
              <Plus className="size-4" /> Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add-to-collection chooser */}
      <Dialog open={!!addToFormula} onOpenChange={(v) => !v && setAddToFormula(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Add to collection</DialogTitle>
            <DialogDescription className="truncate">{addToFormula?.title}</DialogDescription>
          </DialogHeader>
          <div className="max-h-[260px] space-y-1.5 overflow-y-auto">
            {(collections.data ?? []).length === 0 ? (
              <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                Create your first collection first (Collections button above).
              </p>
            ) : (
              (collections.data ?? []).map((c) => {
                const has = addToFormula ? c.items.some((i) => i.formulaId === addToFormula.id) : false
                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      if (!addToFormula) return
                      colFormula.mutate(
                        { collectionId: c.id, formulaId: addToFormula.id, action: has ? 'remove' : 'add' },
                        { onSuccess: () => setAddToFormula(null) }
                      )
                    }}
                    className="flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent"
                  >
                    <span className="min-w-0 truncate font-medium">{c.name}</span>
                    {has ? <span className="flex items-center gap-1 text-xs text-primary"><BookmarkCheck className="size-3.5" /> Remove</span> : <Plus className="size-4 text-muted-foreground" />}
                  </button>
                )
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
