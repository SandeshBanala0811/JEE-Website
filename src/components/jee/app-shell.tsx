'use client'

import { useCallback, useState, useSyncExternalStore } from 'react'
import { useUiStore, VIEW_TITLES, type ViewId } from '@/lib/store'
import { Sidebar, MobileSidebar, UserMenuInline } from '@/components/jee/sidebar'
import { CommandPalette } from '@/components/jee/command-palette'
import { ThemeToggle } from '@/components/jee/theme-toggle'
import { DashboardView } from '@/components/jee/views/dashboard'
import { AnalyticsView } from '@/components/jee/views/analytics'
import { FormulaHubView } from '@/components/jee/views/formulas'
import { SheetsView } from '@/components/jee/views/sheets'
import { NotesView } from '@/components/jee/views/notes'
import { PYQsView } from '@/components/jee/views/pyqs'
import { MockTestsView } from '@/components/jee/views/mock-tests'
import { PracticeView } from '@/components/jee/views/practice'
import { MistakesView } from '@/components/jee/views/mistakes'
import { RevisionView } from '@/components/jee/views/revision'
import { GoalsView } from '@/components/jee/views/goals'
import { SettingsView } from '@/components/jee/views/settings'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useSession, signOut } from 'next-auth/react'
import { useProfile } from '@/hooks/use-data'
import { nextExam } from '@/lib/analytics'
import { Menu, Search, Command as CommandIcon, ChevronDown, CalendarClock } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'

const VALID_VIEWS: ViewId[] = ['dashboard', 'analytics', 'formulas', 'sheets', 'notes', 'pyqs', 'mock-tests', 'practice', 'mistakes', 'revision', 'goals', 'settings']

function viewFromHash(): ViewId {
  if (typeof window === 'undefined') return 'dashboard'
  const h = window.location.hash.replace(/^#\/?/, '')
  return (VALID_VIEWS.includes(h as ViewId) ? h : 'dashboard') as ViewId
}

function subscribeHash(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function AppShell() {
  const { data: session } = useSession()
  const view = useSyncExternalStore(subscribeHash, viewFromHash, () => 'dashboard' as ViewId)
  const [mobileOpen, setMobileOpen] = useState(false)
  const setPaletteOpen = useUiStore((s) => s.setPaletteOpen)

  const navigate = useCallback((v: ViewId) => {
    window.location.hash = `#/${v}`
    setMobileOpen(false)
    const main = document.getElementById('main-scroll')
    if (main) main.scrollTo({ top: 0 })
  }, [])

  const meta = VIEW_TITLES[view]
  const { data: profile } = useProfile()
  const exam = nextExam(profile)
  const name = session?.user?.name ?? 'Student'
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar view={view} onSelect={navigate} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur md:px-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[264px] bg-sidebar p-0">
              <SheetHeader className="sr-only">
                <SheetTitle>Navigation</SheetTitle>
                <SheetDescription>Main navigation menu</SheetDescription>
              </SheetHeader>
              <MobileSidebar view={view} onSelect={navigate} />
            </SheetContent>
          </Sheet>

          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold tracking-tight md:text-[15px]">{meta.title}</h1>
            <p className="hidden truncate text-xs text-muted-foreground sm:block">{meta.subtitle}</p>
          </div>

          <div className="ml-auto flex items-center gap-1.5 md:gap-2">
            {exam ? (
              <div className="hidden items-center gap-1.5 rounded-full border bg-secondary/50 px-3 py-1.5 text-xs md:flex">
                <CalendarClock className="size-3.5 text-amber-500" />
                <span className="font-medium">{exam.label}</span>
                <span className="tabular text-muted-foreground">· {exam.days}d</span>
              </div>
            ) : null}

            <button
              onClick={() => setPaletteOpen(true)}
              className="group flex h-8 items-center gap-2 rounded-lg border bg-secondary/40 px-2.5 text-xs text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
            >
              <Search className="size-3.5" />
              <span className="hidden sm:inline">Search…</span>
              <kbd className="hidden items-center gap-0.5 rounded border bg-background px-1 font-mono text-[10px] sm:flex">
                <CommandIcon className="size-2.5" />K
              </kbd>
            </button>

            <ThemeToggle />

            <div className="mx-1 hidden h-5 w-px bg-border sm:block" />
            <div className="hidden sm:block">
              <UserDropdown name={name} initials={initials} />
            </div>
          </div>
        </header>

        {/* Views */}
        <main id="main-scroll" className="flex-1 overflow-y-auto scroll-smooth">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="mx-auto w-full max-w-[1200px] p-4 pb-16 md:p-6"
            >
              {view === 'dashboard' && <DashboardView onNavigate={navigate} />}
              {view === 'analytics' && <AnalyticsView />}
              {view === 'formulas' && <FormulaHubView />}
              {view === 'sheets' && <SheetsView />}
              {view === 'notes' && <NotesView />}
              {view === 'pyqs' && <PYQsView />}
              {view === 'mock-tests' && <MockTestsView />}
              {view === 'practice' && <PracticeView />}
              {view === 'mistakes' && <MistakesView />}
              {view === 'revision' && <RevisionView />}
              {view === 'goals' && <GoalsView />}
              {view === 'settings' && <SettingsView />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette onNavigate={navigate} />
    </div>
  )
}

function UserDropdown({ name, initials }: { name: string; initials: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-full border bg-secondary/40 py-1 pl-1 pr-2.5 transition-colors hover:border-primary/30"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Avatar className="size-6">
          <AvatarFallback className="bg-primary/15 text-[10px] font-semibold text-primary">{initials}</AvatarFallback>
        </Avatar>
        <span className="max-w-24 truncate text-xs font-medium">{name}</span>
        <ChevronDown className="size-3 text-muted-foreground" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-50 mt-1.5 w-44 rounded-lg border bg-popover p-1 shadow-lg">
            <div className="border-b px-2.5 py-2">
              <p className="truncate text-xs font-medium">{name}</p>
              <p className="truncate text-[11px] text-muted-foreground">Signed in</p>
            </div>
            <div className="p-1">
              <UserMenuInline />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
