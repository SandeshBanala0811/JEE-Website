'use client'

import { useMemo, useRef, useState } from 'react'
import { useFormulas, useFormulaState, useCollections, useCreateCollection, useDeleteCollection, useCollectionFormula } from '@/hooks/use-data'
import { SUBJECT_META, SUBJECTS } from '@/lib/chapters'
import { FormulaFlashcards } from '@/components/jee/formula-flashcards'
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
  ChevronLeft,
  Maximize2,
} from 'lucide-react'
import type { Formula } from '@/lib/types'

type Subject = (typeof SUBJECTS)[number]
type Filter = 'all' | 'bookmarked' | 'unrevised'

export function FormulaHubView() {
  const { data, isLoading, isLoadingError, refetch } = useFormulas()
  const formulas = data?.formulas ?? []
  const state = useFormulaState()
  const collections = useCollections()
  const createCollection = useCreateCollection()
  const deleteCollection = useDeleteCollection()
  const colFormula = useCollectionFormula()

  const [feedback, setFeedback] = useState<{ id: string; kind: 'bookmark' | 'revised'; sequence: number } | null>(null)
  const [subject, setSubject] = useState<Subject>('PHYSICS')
  const [chapter, setChapter] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [collectionsOpen, setCollectionsOpen] = useState(false)
  const [newColName, setNewColName] = useState('')
  const [expandedFormula, setExpandedFormula] = useState<Formula | null>(null)
  const expandTrigger = useRef<HTMLButtonElement | null>(null)
  const [addToFormula, setAddToFormula] = useState<Formula | null>(null)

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

  const toggleBookmark = (f: Formula) => {
    if (!f.bookmarked) setFeedback((previous) => ({ id: f.id, kind: 'bookmark', sequence: (previous?.sequence ?? 0) + 1 }))
    state.mutate({ formulaId: f.id, bookmarked: !f.bookmarked })
  }
  const toggleRevised = (f: Formula) => {
    if (!f.revised) setFeedback((previous) => ({ id: f.id, kind: 'revised', sequence: (previous?.sequence ?? 0) + 1 }))
    state.mutate({ formulaId: f.id, revised: !f.revised })
  }

  const colsFor = (formulaId: string) =>
    (collections.data ?? []).filter((c) => c.items.some((i) => i.formulaId === formulaId))

  const openChapter = (name: string | null) => setChapter(name)
  const openFromCard = (f: Formula) => {
    setSubject(f.subject)
    setChapter(f.chapter)
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Formula Hub"
        subtitle={`Search, bookmark and revise ${formulas.length} formulas — organised chapter by chapter. PDF sheets live in the Sheets & Notes tab.`}
        actions={
          <>
            <FormulaFlashcards formulas={shown} />
            <Button variant="outline" onClick={() => setCollectionsOpen(true)} className="gap-1.5">
              <Layers className="size-4" /> Collections
              {(collections.data ?? []).length > 0 ? (
                <span className="ml-0.5 rounded-full bg-primary/15 px-1.5 text-[10px] font-semibold text-primary">
                  {(collections.data ?? []).length}
                </span>
              ) : null}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Library size" value={formulas.length} suffix="formulas" icon={FlaskConical} />
        <StatCard label="Bookmarked" value={formulas.filter((f) => f.bookmarked).length} icon={Star} sub="Your personal favourites" />
        <StatCard label="Revised" value={formulas.filter((f) => f.revised).length} icon={CheckCircle2} sub="Marked as revised" />
        <StatCard
          label="Collections"
          value={(collections.data ?? []).length}
          icon={Layers}
         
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
                    <span className="tabular font-metric text-xs">{sc?.total}</span>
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
                    filter === f.id ? 'apex-filter-active' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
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
                    !chapter ? 'apex-filter-active font-medium' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  )}
                >
                  All chapters
                  <span className="tabular font-metric text-[11px]">{subjectCounts.find((x) => x.subject === subject)?.total}</span>
                </button>
                {chapters.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => openChapter(c.name === chapter ? null : c.name)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors',
                      chapter === c.name ? 'apex-filter-active font-medium' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    <span className="truncate">{c.name}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {c.bookmarked > 0 && <Star className="size-3 fill-amber-400 text-amber-400" />}
                      <span className="tabular font-metric text-[11px]">{c.total}</span>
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
              <span className="tabular ml-auto rounded-full bg-secondary/70 px-2 py-0.5 text-[11px] text-muted-foreground">
                {shown.length} formula{shown.length === 1 ? '' : 's'}
              </span>
            </div>
          ) : null}

          <div className="apex-glass sticky top-0 z-20 flex flex-col gap-2 rounded-xl border p-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-primary" />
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
                <SelectTrigger className="min-w-0 flex-1" aria-label="Chapter">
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
          ) : isLoadingError ? (
            <EmptyState
              icon={Search}
              title="Could not load formulas"
              description="Try loading the formula library again."
              action={<Button variant="outline" onClick={() => void refetch()}>Try again</Button>}
            />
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
                    data-subject={f.subject}
                    className="apex-panel apex-subject-card group flex min-w-0 flex-col rounded-xl border bg-card p-4 sm:p-5"
                    style={{ animationDelay: `${Math.min(idx, 12) * 20}ms` }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold leading-snug">{f.title}</p>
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
                              <Star key={feedback?.id === f.id && feedback.kind === 'bookmark' ? feedback.sequence : 'idle'} className={cn('size-4', f.bookmarked && 'fill-amber-400', f.bookmarked && feedback?.id === f.id && feedback.kind === 'bookmark' && 'apex-feedback-pop')} />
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
                              <CheckCircle2 key={feedback?.id === f.id && feedback.kind === 'revised' ? feedback.sequence : 'idle'} className={cn('size-4', f.revised && feedback?.id === f.id && feedback.kind === 'revised' && 'apex-feedback-check')} />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>{f.revised ? 'Mark not revised' : 'Mark revised'}</TooltipContent>
                        </Tooltip>
                      </div>
                    </div>

                    <div className="apex-equation-frame mt-3 min-w-0 flex-1 rounded-lg border p-2">
                        <button
                          onClick={() => openFromCard(f)}
                          title={`Open the ${f.chapter} sheet`}
                          className={cn('block max-w-full truncate rounded-full border px-2 py-0.5 text-left text-xs hover:underline', meta.bg, meta.border, meta.text)}
                        >
                          {f.chapter}
                          {f.kind !== 'formula' ? ` · ${f.kind}` : ''}
                        </button>
                      <div className="mt-1 flex min-w-0 items-start gap-1">
                      <div className="min-w-0 flex-1 overflow-x-auto px-1 [&_.katex-display]:my-1 [&_.katex-display]:text-left">
                        <Latex tex={f.latex} />
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0"
                        aria-label={`Expand formula: ${f.title}`}
                        onClick={(event) => {
                          expandTrigger.current = event.currentTarget
                          setExpandedFormula(f)
                        }}
                      >
                        <Maximize2 className="size-4" aria-hidden="true" />
                      </Button>
                      </div>
                    </div>

                    {f.notes ? <p className="mt-2 apex-reading line-clamp-2 text-xs leading-relaxed text-muted-foreground">{f.notes}</p> : null}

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
        </div>
      </div>

      <Dialog open={expandedFormula !== null} onOpenChange={(open) => !open && setExpandedFormula(null)}>
        <DialogContent
          className="grid min-w-0 grid-cols-[minmax(0,1fr)] p-4 sm:max-w-4xl sm:p-6"
          onCloseAutoFocus={(event) => {
            if (expandTrigger.current?.isConnected) {
              event.preventDefault()
              expandTrigger.current.focus()
            }
          }}
        >
          <DialogHeader className="pr-8 text-left">
            <DialogTitle>{expandedFormula?.title}</DialogTitle>
            <DialogDescription>{expandedFormula?.chapter}</DialogDescription>
          </DialogHeader>
          {expandedFormula && (
            <div
              className="max-h-[50dvh] min-w-0 overflow-auto rounded-lg border bg-secondary/30 p-3 [&_.katex-display]:my-1 [&_.katex-display]:text-left"
              tabIndex={0}
              role="region"
              aria-label="Equation"
            >
              <Latex tex={expandedFormula.latex} />
            </div>
          )}
        </DialogContent>
      </Dialog>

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
