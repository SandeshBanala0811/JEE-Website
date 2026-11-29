'use client'

import { useEffect } from 'react'
import { AlertTriangle, RotateCcw, House } from 'lucide-react'
import { Button } from '@/components/ui/button'

/**
 * Route-segment error boundary for every page inside the app shell.
 *
 * Why this exists: when a server-component render fails (transient dev-server
 * hiccup, killed render, interrupted stream), the router used to surface a
 * bare "An error occurred in the Server Components render" toast with no way
 * to recover. This boundary turns that into a visible, retryable card while
 * keeping the surrounding shell (sidebar, footer) intact.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Surface the real stack in the console; the digest alone is shown on-screen.
    console.error('[app-error]', error)
  }, [error])

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 text-center shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
        <div className="mx-auto flex size-11 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-500">
          <AlertTriangle className="size-5" />
        </div>
        <h2 className="mt-4 text-lg font-semibold">Something went sideways</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          This page failed to render — usually a blip while the dev server warms up or a request
          gets cut off. Your data is safe; any change you made already went through.
        </p>
        {error?.digest ? (
          <p className="mt-2.5 font-mono text-[10px] text-muted-foreground/70">digest: {error.digest}</p>
        ) : null}
        <div className="mt-5 flex items-center justify-center gap-2">
          <Button variant="outline" onClick={reset} className="gap-1.5">
            <RotateCcw className="size-4" /> Try again
          </Button>
          <Button onClick={() => (window.location.href = '/')} className="gap-1.5">
            <House className="size-4" /> Dashboard
          </Button>
        </div>
      </div>
    </div>
  )
}
