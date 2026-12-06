'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useUiStore, VIEW_TITLES, type ViewId } from '@/lib/store'
import { Sidebar, MobileSidebar } from '@/components/jee/sidebar'
import { CommandPalette } from '@/components/jee/command-palette'
import { ThemeToggle } from '@/components/jee/theme-toggle'
import { UserDropdown } from '@/components/jee/user-menu'
import { useProfile } from '@/hooks/use-data'
import { useMounted } from '@/hooks/use-mounted'
import { nextExam } from '@/lib/analytics'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Menu, Search, Command as CommandIcon, CalendarClock } from 'lucide-react'

// Route-based app shell used by the (app) route group. It renders the
// chrome (sidebar, topbar, command palette) in a layout so it persists
// across real route changes. Every view lives on its own route now.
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

  const meta = VIEW_TITLES[view] ?? VIEW_TITLES.dashboard
  const { data: profile } = useProfile()
  const mounted = useMounted()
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
      <Sidebar view={view} onSelect={navigate} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="flex h-16 shrink-0 items-center gap-3 border-b bg-background/75 px-4 backdrop-blur md:px-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                aria-label="Open navigation menu"
                // Radix derives aria-controls from React's useId; under
                // streaming SSR the generated value can differ between the
                // server and the first client render (upstream issue, see
                // radix-ui/primitives#3700). Attribute-only and cosmetic for
                // a closed sheet — suppress the warning.
                suppressHydrationWarning
              >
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
            <h1 className="truncate font-display text-sm font-semibold tracking-tight md:text-[15px]">{meta.title}</h1>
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
              aria-label="Open command palette"
              className="group flex h-9 min-w-0 items-center gap-2 rounded-lg border bg-secondary/60 px-3 text-xs text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
            >
              <Search className="size-3.5 text-primary" />
              <span className="hidden sm:inline">Search or jump to…</span>
              <kbd className="hidden items-center gap-0.5 rounded border bg-background px-1 font-mono text-[10px] sm:flex">
                <CommandIcon className="size-2.5" />K
              </kbd>
            </button>

            <ThemeToggle />

            <div className="mx-1 hidden h-5 w-px bg-border sm:block" />
            <div className="hidden sm:block">
              <UserDropdown name={name} initials={initials} role={profile?.role} />
            </div>
          </div>
        </header>

        {/* Page content */}
        <main id="main-scroll" className="flex-1 overflow-y-auto scroll-smooth">
          <div className="mx-auto w-full max-w-[1440px] p-4 pb-16 md:p-6 xl:p-8">{children}</div>
        </main>
      </div>

      <CommandPalette onNavigate={navigate} />
    </div>
  )
}
