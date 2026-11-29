'use client'

import { useState } from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ChevronDown } from 'lucide-react'
import { UserMenuInline } from '@/components/jee/sidebar'

import type { Profile } from '@/lib/types'

// Shared user dropdown chip for the topbar. Lives in its own module so both the
// hash-based AppShell and the route-based shell can use it without pulling
// every view into the bundle.
export function UserDropdown({ name, initials, role }: { name: string; initials: string; role?: Profile['role'] }) {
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
              <p className="flex items-center gap-1.5 truncate text-xs font-medium">
                {name}
                {role === 'ADMIN' ? (
                  <span className="inline-flex shrink-0 items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-1.5 py-px text-[9px] font-semibold uppercase tracking-wide text-amber-500">
                    Admin
                  </span>
                ) : null}
              </p>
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
