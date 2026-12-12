'use client'

import { useEffect, useState } from 'react'
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { useUiStore, VIEW_TITLES, type ViewId } from '@/lib/store'
import { useFormulas, useMockTests } from '@/hooks/use-data'
import { Latex } from '@/components/jee/latex'
import {
  LayoutDashboard,
  BarChart3,
  FunctionSquare,
  FileStack,
  NotebookText,
  FileQuestion,
  ClipboardList,
  PencilLine,
  BookX,
  RefreshCcw,
  Target,
  Settings2,
  Plus,
  Search,
} from 'lucide-react'

const NAV_ITEMS: Array<{ id: ViewId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: VIEW_TITLES.dashboard.title, icon: LayoutDashboard },
  { id: 'analytics', label: VIEW_TITLES.analytics.title, icon: BarChart3 },
  { id: 'formulas', label: VIEW_TITLES.formulas.title, icon: FunctionSquare },
  { id: 'sheets', label: VIEW_TITLES.sheets.title, icon: FileStack },
  { id: 'notes', label: VIEW_TITLES.notes.title, icon: NotebookText },
  { id: 'pyqs', label: VIEW_TITLES.pyqs.title, icon: FileQuestion },
  { id: 'mock-tests', label: VIEW_TITLES['mock-tests'].title, icon: ClipboardList },
  { id: 'practice', label: VIEW_TITLES.practice.title, icon: PencilLine },
  { id: 'mistakes', label: VIEW_TITLES.mistakes.title, icon: BookX },
  { id: 'revision', label: VIEW_TITLES.revision.title, icon: RefreshCcw },
  { id: 'goals', label: VIEW_TITLES.goals.title, icon: Target },
  { id: 'settings', label: VIEW_TITLES.settings.title, icon: Settings2 },
]

export function CommandPalette({ onNavigate }: { onNavigate: (v: ViewId) => void }) {
  const open = useUiStore((s) => s.paletteOpen)
  const setPaletteOpenStore = useUiStore((s) => s.setPaletteOpen)
  const requestDialog = useUiStore((s) => s.requestDialog)

  const { data: formulaData } = useFormulas()
  const { data: tests } = useMockTests()
  const [query, setQuery] = useState('')

  const setOpen = (v: boolean) => {
    setPaletteOpenStore(v)
    if (!v) setQuery('')
  }

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setPaletteOpenStore(!open)
      }
    }
    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [open, setPaletteOpenStore])

  const q = query.trim().toLowerCase()
  const formulaHits =
    formulaData?.formulas
      .filter(
        (f) =>
          !q ||
          f.title.toLowerCase().includes(q) ||
          f.chapter.toLowerCase().includes(q) ||
          f.tags.includes(q)
      )
      .slice(0, 6) ?? []
  const testHits =
    tests
      ?.filter((t) => q && (t.name.toLowerCase().includes(q) || t.date.includes(q)))
      .slice(0, 4) ?? []

  const go = (v: ViewId) => {
    onNavigate(v)
    setOpen(false)
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen} className="apex-glass border-border sm:max-w-xl">
      <CommandInput placeholder="Search chapters, formulas, pages or actions…" value={query} onValueChange={setQuery} />
      <CommandList className="max-h-[420px]">
        <CommandEmpty>{q ? 'No matches found.' : 'Start typing to search.'}</CommandEmpty>
        <CommandGroup heading="Quick actions">
          <CommandItem onSelect={() => { go('mock-tests'); requestDialog('mock-tests', 'add-mock') }}>
            <Plus className="size-4 text-primary" /> Log a mock test
            <kbd className="ml-auto text-[10px] text-muted-foreground">↵</kbd>
          </CommandItem>
          <CommandItem onSelect={() => { go('practice'); requestDialog('practice', 'add-practice') }}>
            <Plus className="size-4 text-primary" /> Log a practice session
          </CommandItem>
          <CommandItem onSelect={() => { go('mistakes'); requestDialog('mistakes', 'add-mistake') }}>
            <Plus className="size-4 text-primary" /> Record a mistake
          </CommandItem>
          <CommandItem onSelect={() => { go('goals'); requestDialog('goals', 'add-goal') }}>
            <Plus className="size-4 text-primary" /> Create a goal
          </CommandItem>
        </CommandGroup>
        <CommandGroup heading="Navigate">
          {NAV_ITEMS.map((item) => (
            <CommandItem key={item.id} onSelect={() => go(item.id)}>
              <item.icon className="size-4 text-primary" /> {item.label}
            </CommandItem>
          ))}
        </CommandGroup>
        {q && formulaHits.length > 0 && (
          <CommandGroup heading="Formulas">
            {formulaHits.map((f) => (
              <CommandItem key={f.id} onSelect={() => go('formulas')} className="items-start py-2.5">
                <Search className="mt-0.5 size-3.5 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{f.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {f.chapter} · {f.subject.charAt(0) + f.subject.slice(1).toLowerCase()}
                  </p>
                  <div className="mt-1 max-h-14 overflow-hidden rounded-md border bg-secondary/40 px-2 py-1">
                    <Latex tex={f.latex} className="text-[11px]" />
                  </div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {q && testHits.length > 0 && (
          <CommandGroup heading="Mock tests">
            {testHits.map((t) => (
              <CommandItem key={t.id} onSelect={() => go('mock-tests')}>
                <ClipboardList className="size-4 text-muted-foreground" />
                <div>
                  <p className="text-[13px] font-medium">{t.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · {t.physics + t.chemistry + t.math}/
                    {t.maxPerSubject * 3}
                  </p>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  )
}
