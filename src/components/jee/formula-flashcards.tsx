'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Layers } from 'lucide-react'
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

function shuffled<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const item = result[i]
    result[i] = result[j]
    result[j] = item
  }
  return result
}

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
  const [index, setIndex] = useState(0)
  const answer = useRef<HTMLDivElement>(null)
  const question = useRef<HTMLButtonElement>(null)
  const card = session[index]

  useEffect(() => {
    if (revealed) answer.current?.focus({ preventScroll: true })
  }, [revealed])

  function move(step: number) {
    setIndex(Math.min(Math.max(index + step, 0), session.length - 1))
    setRevealed(false)
  }

  function start() {
    const schedule = readSchedule(storageKey)
    const now = Date.now()
    const due = formulas.filter(({ id }) => (schedule[id]?.dueAt ?? 0) <= now)
    const returning = shuffled(due.filter(({ id }) => schedule[id]))
    const newCards = shuffled(due.filter(({ id }) => !schedule[id]))
    const deck = [...returning, ...newCards].slice(0, 15)
    setReviews(schedule)
    setIndex(0)
    setSession(deck.map((formula) => ({ formula, retry: false })))
    setHadCards(deck.length > 0)
    setRevealed(false)
  }

  function rate(remembered: boolean) {
    if (!card || !revealed) return
    const { formula, retry } = card
    const remaining = session.filter((_, position) => position !== index)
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
    setIndex(Math.max(0, Math.min(index, remaining.length - 1)))
    setRevealed(false)
    requestAnimationFrame(() => question.current?.focus({ preventScroll: true }))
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
            <div className="apex-flashcard" data-revealed={revealed}>
              <div key={`${card.formula.id}:${card.retry}`} className="apex-flashcard-inner">
                <button
                  ref={question}
                  type="button"
                  tabIndex={revealed ? -1 : 0}
                  aria-hidden={revealed}
                  onClick={() => setRevealed(true)}
                  className="apex-flashcard-face group flex flex-col justify-center rounded-xl border bg-card p-5 text-left hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span className="text-xs text-muted-foreground">{SUBJECT_META[card.formula.subject].label} · {card.formula.chapter}</span>
                  <span className="mt-2 text-lg font-semibold">{card.formula.title}</span>
                  <span className="mt-4 text-sm font-medium text-primary">Tap card to reveal</span>
                </button>
                <div
                  ref={answer}
                  tabIndex={-1}
                  aria-hidden={!revealed}
                  aria-label="Answer"
                  className="apex-flashcard-face apex-flashcard-answer min-w-0 rounded-xl border bg-card p-5"
                >
                  {revealed && (
                    <>
                      <h3 className="text-base font-semibold">{card.formula.title}</h3>
                      <div className="mt-3 min-w-0 overflow-x-auto border-t pt-3 [&_.katex-display]:text-left">
                        <Latex tex={card.formula.latex} />
                      </div>
                      {card.formula.notes && <p className="mt-2 text-sm text-muted-foreground">{card.formula.notes}</p>}
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button type="button" size="icon" variant="outline" aria-label="Previous flashcard" disabled={index === 0} onClick={() => move(-1)}>
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </Button>
                <p role="status" className="min-w-16 text-center text-sm tabular text-muted-foreground">{index + 1} of {session.length}</p>
                <Button type="button" size="icon" variant="outline" aria-label="Next flashcard" disabled={index === session.length - 1} onClick={() => move(1)}>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
              {revealed && (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => rate(false)}>Review again</Button>
                  <Button onClick={() => rate(true)}>Got it</Button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <p role="status" className="py-5 text-sm text-muted-foreground">{hadCards ? 'Session complete. Open Flashcards again to review more due cards.' : 'No cards due with these filters. Try another subject or chapter.'}</p>
        )}
      </DialogContent>
    </Dialog>
  )
}
