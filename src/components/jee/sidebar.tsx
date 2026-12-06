'use client'

import { useSession, signOut } from 'next-auth/react'
import { useUiStore, type ViewId } from '@/lib/store'
import { nextExam } from '@/lib/analytics'
import { useProfile } from '@/hooks/use-data'
import { cn } from '@/lib/utils'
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
  PanelLeftClose,
  PanelLeftOpen,
  ChevronsLeft,
  Flame,
  Sparkles,
  Search,
} from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ThemeToggle } from '@/components/jee/theme-toggle'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useMounted } from '@/hooks/use-mounted'

const NAV: Array<{ section: string; items: Array<{ id: ViewId; label: string; icon: React.ComponentType<{ className?: string }> }> }> = [
  {
    section: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    section: 'Practice',
    items: [
      { id: 'formulas', label: 'Formula Hub', icon: FunctionSquare },
      { id: 'sheets', label: 'Sheets', icon: FileStack },
      { id: 'notes', label: 'Short Notes', icon: NotebookText },
      { id: 'pyqs', label: 'PYQs', icon: FileQuestion },
      { id: 'mock-tests', label: 'Mock Tests', icon: ClipboardList },
      { id: 'practice', label: 'Question Practice', icon: PencilLine },
      { id: 'mistakes', label: 'Mistake Book', icon: BookX },
    ],
  },
  {
    section: 'Progress',
    items: [
      { id: 'revision', label: 'Revision Tracker', icon: RefreshCcw },
      { id: 'goals', label: 'Goals & Targets', icon: Target },
    ],
  },
  {
    section: 'System',
    items: [{ id: 'settings', label: 'Settings & Data', icon: Settings2 }],
  },
]

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 overflow-hidden">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-secondary/60 shadow-inner">
        <svg viewBox="0 0 32 32" className="size-[18px] text-primary">
          <path d="M8 24 16 8l8 16h-4.2L16 15.6 12.2 24z" fill="currentColor" />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold tracking-tight">
            Apex<span className="text-primary">JEE</span>
          </p>
          <p className="truncate text-[10px] leading-tight text-muted-foreground">STUDY WORKSPACE</p>
        </div>
      )}
    </div>
  )
}

function NavLink({
  item,
  active,
  collapsed,
  onSelect,
}: {
  item: { id: ViewId; label: string; icon: React.ComponentType<{ className?: string }> }
  active: boolean
  collapsed: boolean
  onSelect: () => void
}) {
  const link = (
    <button
      onClick={onSelect}
      className={cn(
        'group relative flex h-9 w-full items-center gap-2.5 rounded-lg border border-transparent px-2.5 text-[13px] font-medium transition-colors duration-150',
        active ? 'border-primary/30 bg-accent text-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
        collapsed && 'justify-center px-0'
      )}
      aria-current={active ? 'page' : undefined}
    >
      {active && <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary" />}
      <item.icon className={cn('size-[17px] shrink-0 text-primary/75', active && 'text-primary')} />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </button>
  )
  if (!collapsed) return link
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" className="text-xs">
        {item.label}
      </TooltipContent>
    </Tooltip>
  )
}

function CountdownWidget() {
  // Render nothing until mounted: the server and the first client render
  // must agree on this subtree (it sits before radix id consumers), and the
  // profile-conditional widget otherwise shifts hydration ids. It appears
  // one frame after mount with the already-hydrated profile — no fetch.
  const mounted = useMounted()
  const { data: profile } = useProfile()
  const exam = nextExam(profile)
  if (!mounted || !exam) return null
  return (
    <div className="mx-2 mb-2 rounded-lg border bg-secondary/40 p-3">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        <Flame className="size-3 text-amber-500" />
        Next exam
      </div>
      <p className="mt-1 truncate text-xs font-medium text-foreground/80">{exam.label}</p>
      <p className="tabular font-metric mt-0.5 text-lg font-semibold tracking-tight text-primary">
        {exam.days} <span className="text-xs font-medium text-muted-foreground">days left</span>
      </p>
    </div>
  )
}

export function SidebarContent({
  view,
  onSelect,
  collapsed,
}: {
  view: ViewId
  onSelect: (v: ViewId) => void
  collapsed: boolean
}) {
  const openPalette = useUiStore((s) => s.setPaletteOpen)
  return (
    <div className="flex h-full flex-col">
      <div className={cn('flex h-14 items-center border-b px-3', collapsed && 'justify-center px-0')}>
        <Logo compact={collapsed} />
      </div>
      <MadeByTag collapsed={collapsed} />
      <nav className="flex-1 space-y-4 overflow-y-auto px-2 py-3" aria-label="Main navigation">
        {NAV.map((group) => (
          <div key={group.section}>
            {!collapsed && (
              <p className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">{group.section}</p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink key={item.id} item={item} active={view === item.id} collapsed={collapsed} onSelect={() => onSelect(item.id)} />
              ))}
            </div>
          </div>
        ))}
      </nav>
      {!collapsed && (
        <div className="mx-2 mb-2 hidden border-t pt-2 lg:block">
          <button onClick={() => openPalette(true)} className="flex w-full items-center gap-2 rounded-lg border bg-secondary/50 px-3 py-2.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground" aria-label="Quick search">
            <Search className="size-4 text-primary" />
            <span className="flex-1 text-left">Quick search</span>
            <kbd className="font-mono text-[10px] text-primary">Ctrl K</kbd>
          </button>
        </div>
      )}
      {!collapsed && <CountdownWidget />}
      <div className={cn('flex items-center gap-1 border-t p-2', collapsed && 'flex-col')}>
        <ThemeToggle />
        <CollapseButton />
      </div>
    </div>
  )
}

/** Creator credit below the sidebar logo. */
function MadeByTag({ collapsed }: { collapsed: boolean }) {
  if (collapsed) {
    return (
      <div className="flex shrink-0 justify-center pt-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <div
              className="flex size-8 items-center justify-center rounded-lg border border-primary/40 bg-primary/15 text-sm font-bold text-primary"
              aria-label="Made By Sandesh"
            >
              S
            </div>
          </TooltipTrigger>
          <TooltipContent side="right" className="text-xs">
            Made By Sandesh
          </TooltipContent>
        </Tooltip>
      </div>
    )
  }
  return (
    <div className="mx-3 mt-2 flex shrink-0 items-center justify-center gap-2 rounded-lg border border-primary/35 bg-primary/10 px-3 py-2">
      <Sparkles className="size-4 shrink-0 text-primary" />
      <p className="text-sm font-medium text-foreground">
        Made By <span className="font-bold text-primary">Sandesh</span>
      </p>
    </div>
  )
}

function CollapseButton() {
  const collapsed = useUiStore((s) => s.collapsed)
  const toggle = useUiStore((s) => s.toggleCollapsed)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={toggle}
          className="hidden h-8 flex-1 items-center justify-center gap-1.5 rounded-md text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:flex"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="size-3.5" /> : <PanelLeftClose className="size-3.5" />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">{collapsed ? 'Expand sidebar' : 'Collapse sidebar'}</TooltipContent>
    </Tooltip>
  )
}

export function Sidebar({ view, onSelect }: { view: ViewId; onSelect: (v: ViewId) => void }) {
  const collapsed = useUiStore((s) => s.collapsed)
  return (
    <aside
      className={cn(
        'hidden shrink-0 border-r bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-in-out lg:block',
        collapsed ? 'w-[64px]' : 'w-[236px]'
      )}
    >
      <SidebarContent view={view} onSelect={onSelect} collapsed={collapsed} />
    </aside>
  )
}

export function MobileSidebar({ view, onSelect }: { view: ViewId; onSelect: (v: ViewId) => void }) {
  return <SidebarContent view={view} onSelect={onSelect} collapsed={false} />
}

export function UserMenuInline() {
  const { data: session } = useSession()
  const name = session?.user?.name ?? 'Student'
  return (
    <button
      onClick={() => void signOut({ callbackUrl: '/' })}
      className="flex w-full items-center gap-2.5 rounded-lg border bg-secondary/40 p-2 text-left transition-colors hover:bg-accent"
    >
      <Avatar className="size-7">
        <AvatarFallback className="bg-primary/15 text-[11px] font-semibold text-primary">
          {name
            .split(' ')
            .map((p) => p[0])
            .slice(0, 2)
            .join('')
            .toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium">{name}</p>
        <p className="truncate text-[10px] text-muted-foreground">Sign out</p>
      </div>
      <ChevronsLeft className="size-3 text-muted-foreground" />
    </button>
  )
}
