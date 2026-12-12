'use client'

import { useState, type FormEvent } from 'react'
import { useCreatePractice } from '@/hooks/use-data'
import { CHAPTERS, SUBJECT_META, SUBJECTS, type Subject } from '@/lib/chapters'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export function QuickPracticeLog({ open, onOpenChange, onCloseAutoFocus }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCloseAutoFocus: (event: Event) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={onCloseAutoFocus} className="apex-glass max-h-[90dvh] overflow-y-auto max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <DialogHeader>
          <DialogTitle>Log practice</DialogTitle>
          <DialogDescription>Save your question counts and get back to studying.</DialogDescription>
        </DialogHeader>
        {open && <PracticeCounts onSaved={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function PracticeCounts({ onSaved }: { onSaved: () => void }) {
  const [subject, setSubject] = useState<Subject>('PHYSICS')
  const [chapter, setChapter] = useState('')
  const [attempted, setAttempted] = useState('')
  const [correct, setCorrect] = useState('')
  const [error, setError] = useState('')
  const create = useCreatePractice()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (create.isPending) return
    const total = Number(attempted)
    const right = Number(correct)
    if (!chapter || !attempted || !correct || !Number.isSafeInteger(total) || !Number.isSafeInteger(right) || total < 1 || right < 0 || right > total || total > 2147483647) {
      setError('Choose a chapter and enter valid counts. Correct answers cannot exceed attempts.')
      return
    }
    setError('')
    create.mutate({ subject, chapter, attempted: total, correct: right }, { onSuccess: onSaved })
  }

  const selectClass = 'h-9 w-full rounded-md border bg-background px-3 text-sm'
  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="space-y-2">
        <Label htmlFor="quick-practice-subject">Subject</Label>
        <select id="quick-practice-subject" className={selectClass} value={subject} onChange={(e) => {
          setSubject(e.target.value as Subject)
          setChapter('')
        }}>
          {SUBJECTS.map((value) => <option key={value} value={value}>{SUBJECT_META[value].label}</option>)}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="quick-practice-chapter">Chapter</Label>
        <select id="quick-practice-chapter" className={selectClass} value={chapter} onChange={(e) => setChapter(e.target.value)} required>
          <option value="">Choose a chapter</option>
          {CHAPTERS[subject].map((name) => <option key={name}>{name}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="quick-practice-attempted">Attempted</Label>
          <Input id="quick-practice-attempted" inputMode="numeric" type="number" min={1} max={2147483647} required value={attempted} onChange={(e) => setAttempted(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="quick-practice-correct">Correct</Label>
          <Input id="quick-practice-correct" inputMode="numeric" type="number" min={0} required value={correct} onChange={(e) => setCorrect(e.target.value)} />
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <DialogFooter>
        <Button type="submit" disabled={create.isPending}>{create.isPending ? 'Saving…' : 'Save'}</Button>
      </DialogFooter>
    </form>
  )
}
