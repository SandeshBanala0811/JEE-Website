'use client'

import { useState } from 'react'
import { Layers } from 'lucide-react'
import { Latex } from '@/components/jee/latex'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { useProfile } from '@/hooks/use-data'
import { SUBJECT_META } from '@/lib/chapters'
import type { Formula } from '@/lib/types'

type Review = { dueAt: number; streak: number }
type ReviewSchedule = Record<string, Review>
type SessionCard = { formula: Formula; retry: boolean }
const day = 24 * 60 * 60 * 1000

function readSchedule(key: string | undefined): ReviewSchedule {
  if (!key) return {}
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? '{}')
    if (stored && typeof stored === 'object') return stored
  } catch {
    // The cards still work if browser storage is unavailable.
  }
  return {}
}

export function FormulaFlashcards({ formulas }: { formulas: Formula[] }) {
  const { data: profile } = useProfile()
  const storageKey = profile?.id ? `apexjee:flashcard-reviews:${profile.id}` : undefined
  const [open, setOpen] = useState(false)
  const [session, setSession] = useState<SessionCard[]>([])
  const [reviews, setReviews] = useState<ReviewSchedule>({})
  const [revealed, setRevealed] = useState(false)
  const [hadCards, setHadCards] = useState(false)
  const card = session[0]

  function start() {
    const schedule = readSchedule(storageKey)
    const now = Date.now()
    const due = formulas
      .filter(({ id }) => (schedule[id]?.dueAt ?? 0) <= now)
      .sort((a, b) => (schedule[a.id]?.dueAt ?? now) - (schedule[b.id]?.dueAt ?? now))
      .slice(0, 15)
    setReviews(schedule)
    setSession(due.map((formula) => ({ formula, retry: false })))
    setHadCards(due.length > 0)
    setRevealed(false)
  }

  function rate(remembered: boolean) {
    if (!card || !revealed) return
    const { formula, retry } = card
    const remaining = session.slice(1)
    // Revisit each miss once in this session and keep it due tomorrow.
    if (!remembered && !retry) remaining.push({ formula, retry: true })
    if (!retry || !remembered) {
      const streak = remembered ? (reviews[formula.id]?.streak ?? 0) + 1 : 0
      const interval = streak === 0 ? 1 : streak === 1 ? 3 : 7
      const updated = { ...reviews, [formula.id]: { streak, dueAt: Date.now() + interval * day } }
      setReviews(updated)
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(updated))
        } catch {
          // Continue the current review when storage is unavailable.
        }
      }
    }
    setSession(remaining)
    setRevealed(false)
  }

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (next) start()
      setOpen(next)
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={formulas.length === 0} className="gap-1.5">
          <Layers className="size-4" aria-hidden="true" /> Flashcards
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Formula flashcards</DialogTitle>
          <DialogDescription>Recall formulas from your current filters. Review dates are saved on this device.</DialogDescription>
        </DialogHeader>
        {card ? (
          <div className="grid min-w-0 gap-4">
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">{SUBJECT_META[card.formula.subject].label} · {card.formula.chapter}</p>
              <h3 className="mt-2 text-lg font-semibold">{card.formula.title}</h3>
              {revealed && (
                <div className="mt-3 min-w-0 overflow-x-auto border-t pt-3 [&_.katex-display]:text-left" aria-live="polite">
                  <Latex tex={card.formula.latex} />
                  {card.formula.notes && <p className="mt-2 text-sm text-muted-foreground">{card.formula.notes}</p>}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p role="status" className="text-sm text-muted-foreground">{session.length} left in this session</p>
              <div className="flex gap-2">
                {revealed ? (
                  <>
                    <Button variant="outline" onClick={() => rate(false)}>Review again</Button>
                    <Button onClick={() => rate(true)}>Got it</Button>
                  </>
                ) : <Button onClick={() => setRevealed(true)}>Reveal answer</Button>}
              </div>
            </div>
          </div>
        ) : (
          <p role="status" className="py-5 text-sm text-muted-foreground">{hadCards ? 'Session complete. Open Flashcards again to review more due cards.' : 'No cards due with these filters. Try another subject or chapter.'}</p>
        )}
      </DialogContent>
    </Dialog>
  )
}
