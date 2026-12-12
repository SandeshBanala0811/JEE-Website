'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useUiStore, VIEW_TITLES, type ViewId } from '@/lib/store'
import { Sidebar, MobileSidebar } from '@/components/jee/sidebar'
import { QuickPracticeLog } from '@/components/jee/quick-practice-log'
import { CommandPalette } from '@/components/jee/command-palette'
import { ThemeToggle } from '@/components/jee/theme-toggle'
import { UserDropdown } from '@/components/jee/user-menu'
import { useProfile } from '@/hooks/use-data'
import { useMounted } from '@/hooks/use-mounted'
import { nextExam } from '@/lib/analytics'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

import { Menu, Search, CalendarClock, House, BookOpen, PencilLine, ClipboardList } from 'lucide-react'
import Link from 'next/link'

const mobileTabs = [
  { view: 'dashboard', label: 'Home', icon: House, views: ['dashboard'] },
  { view: 'notes', label: 'Resources', icon: BookOpen, views: ['notes', 'sheets', 'formulas', 'pyqs'] },
  { view: 'practice', label: 'Practice', icon: PencilLine, views: ['practice'] },
  { view: 'mock-tests', label: 'Mocks', icon: ClipboardList, views: ['mock-tests'] },
] as const

// Route-based app shell used by the (app) route group. It renders the
// chrome (sidebar, topbar, command palette) in a layout so it persists
// across real route changes. Every view lives on its own route now.
export function RouteAppShell({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const sidebarCollapsed = useUiStore((s) => s.collapsed)
  const setPaletteOpen = useUiStore((s) => s.setPaletteOpen)
  const [quickLogOpen, setQuickLogOpen] = useState(false)
  const mobileMenuTrigger = useRef<HTMLButtonElement>(null)
  const quickLogTrigger = useRef<HTMLElement | null>(null)

  const view = (pathname.split('/')[1] || 'dashboard') as ViewId

  const navigate = useCallback(
    (v: ViewId) => {
      setMobileOpen(false)
      router.push(`/${v}`)
    },
    [router]
  )

  // The layout persists across route changes, so scroll the content area
  // back to the top on every navigation (the old hash shell did the same).
  useEffect(() => {
    const main = document.getElementById('main-scroll')
    if (main) main.scrollTo({ top: 0 })
  }, [pathname])

  useEffect(() => {
    function quickLog(event: KeyboardEvent) {
      const target = event.target
      if (event.defaultPrevented || event.repeat || event.isComposing ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
          event.key.toLowerCase() !== 'n' ||
          (target instanceof Element && target.closest('input, textarea, select, [contenteditable], [role="textbox"], [role="dialog"], [role="alertdialog"]')) ||
          document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]')) return
      event.preventDefault()
      quickLogTrigger.current = target instanceof HTMLElement ? target : null
      setQuickLogOpen(true)
    }
    window.addEventListener('keydown', quickLog)
    return () => window.removeEventListener('keydown', quickLog)
  }, [])

  const meta = VIEW_TITLES[view] ?? VIEW_TITLES.dashboard
  const { data: profile } = useProfile()
  const mounted = useMounted()
  const searchShortcut = mounted && /^Mac/.test(navigator.platform) ? '⌘K' : 'Ctrl K'
  // Gated until mounted so the server and the first client render agree on
  // this conditional subtree (radix id consumers follow it in the header).
  const exam = mounted ? nextExam(profile) : null
  const name = session?.user?.name ?? 'Student'
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <div className="apex-workspace flex h-dvh overflow-hidden">
      <Sidebar view={view} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="flex h-16 shrink-0 items-center gap-3 border-b bg-background/75 px-4 backdrop-blur md:px-6">

          <div className="min-w-0">
            <h1 className="truncate font-display text-sm font-semibold tracking-tight md:text-[15px]">{meta.title}</h1>
            <p className={sidebarCollapsed ? 'hidden' : 'hidden truncate text-xs text-muted-foreground lg:block'}>{meta.subtitle}</p>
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
              aria-label="Open command palette"
              className="group flex h-9 min-w-0 items-center gap-2 rounded-lg border bg-secondary/60 px-3 text-xs text-muted-foreground transition-colors hover:border-primary/20 hover:text-foreground"
            >
              <Search className="size-3.5 text-primary" />
              <span className="hidden sm:inline">Search or jump to…</span>
              <kbd className="hidden items-center gap-0.5 rounded border bg-background px-1 font-mono text-[10px] sm:flex">
                {searchShortcut}
              </kbd>
            </button>

            <button
              type="button"
              aria-keyshortcuts="N"
              onClick={(event) => {
                quickLogTrigger.current = event.currentTarget
                setQuickLogOpen(true)
              }}
              className="hidden h-9 shrink-0 items-center gap-2 rounded-lg border px-3 text-xs hover:bg-accent lg:flex"
            >
              <PencilLine className="size-3.5 text-primary" aria-hidden="true" />
              Log practice
            </button>
            <ThemeToggle />

            <div className="mx-1 hidden h-5 w-px bg-border sm:block" />
            <div className="hidden sm:block">
              <UserDropdown name={name} initials={initials} role={profile?.role} />
            </div>
          </div>
        </header>

        {/* Page content */}
        <main id="main-scroll" data-view={view} className="flex-1 overflow-y-auto scroll-smooth">
          <div className="mx-auto w-full max-w-[1440px] p-4 pb-16 md:p-6 xl:p-8">{children}</div>
        </main>
        <nav aria-label="Study navigation" className="grid shrink-0 grid-cols-5 border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden">
          {mobileTabs.map(({ view: destination, label, icon: Icon, views }) => {
            const active = views.some((item) => item === view)
            return (
              <Link key={destination} href={`/${destination}`} aria-current={active ? 'location' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 border-t-2 text-[11px] ${active ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'}`}>
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </Link>
            )
          })}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button ref={mobileMenuTrigger} type="button" suppressHydrationWarning
                className="flex min-h-14 flex-col items-center justify-center gap-1 border-t-2 border-transparent text-[11px] text-muted-foreground">
                <Menu className="size-4" aria-hidden="true" /> More
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="flex w-[264px] flex-col gap-0 bg-sidebar p-0">
              <SheetHeader className="sr-only">
                <SheetTitle>Navigation</SheetTitle>
                <SheetDescription>Main navigation menu</SheetDescription>
              </SheetHeader>
              <button
                type="button"
                className="mx-3 mt-12 flex items-center gap-2 rounded-lg border border-primary/25 p-3 text-sm font-semibold hover:bg-accent"
                onClick={() => {
                  quickLogTrigger.current = mobileMenuTrigger.current
                  setMobileOpen(false)
                  setQuickLogOpen(true)
                }}
              >
                <PencilLine className="size-4" aria-hidden="true" /> Log practice
              </button>
              <div className="min-h-0 flex-1">
                <MobileSidebar view={view} onNavigate={() => setMobileOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>
        </nav>
      </div>

      <CommandPalette onNavigate={navigate} />
      <QuickPracticeLog
        open={quickLogOpen}
        onOpenChange={setQuickLogOpen}
        onCloseAutoFocus={(event) => {
          if (quickLogTrigger.current?.isConnected) {
            event.preventDefault()
            quickLogTrigger.current.focus()
          }
        }}
      />
    </div>
  )
}
