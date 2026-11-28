'use client'

import { useCallback, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useUiStore, VIEW_TITLES, type ViewId } from '@/lib/store'
import { Sidebar, MobileSidebar } from '@/components/jee/sidebar'
import { CommandPalette } from '@/components/jee/command-palette'
import { ThemeToggle } from '@/components/jee/theme-toggle'
import { UserDropdown } from '@/components/jee/user-menu'
import { useProfile } from '@/hooks/use-data'
import { nextExam } from '@/lib/analytics'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Menu, Search, Command as CommandIcon, CalendarClock } from 'lucide-react'

// Route-based app shell used by the (app) route group. It renders the same
// chrome as the hash-based AppShell (sidebar, topbar, command palette) but
// lives in a layout so the shell persists across real route changes.
//
// Navigation rules:
//  - views that already migrated (ROUTED_VIEWS) -> their real route
//  - legacy views                                -> back to /#/view on `/`
const ROUTED_VIEWS: ViewId[] = ['settings']

export function RouteAppShell({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const setPaletteOpen = useUiStore((s) => s.setPaletteOpen)

  const view = (pathname.split('/')[1] || 'dashboard') as ViewId

  const navigate = useCallback(
    (v: ViewId) => {
      setMobileOpen(false)
      if (ROUTED_VIEWS.includes(v)) {
        router.push(`/${v}`)
        return
      }
      router.push(`/#/${v}`)
    },
    [router]
  )

  const meta = VIEW_TITLES[view] ?? VIEW_TITLES.dashboard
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

        {/* Page content */}
        <main id="main-scroll" className="flex-1 overflow-y-auto scroll-smooth">
          <div className="mx-auto w-full max-w-[1200px] p-4 pb-16 md:p-6">{children}</div>
        </main>
      </div>

      <CommandPalette onNavigate={navigate} />
    </div>
  )
}
