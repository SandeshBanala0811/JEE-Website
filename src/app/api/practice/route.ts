import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, badRequest, parseDate, timedReadJson } from '@/lib/api-helpers'
import { SUBJECTS } from '@/lib/chapters'

export async function GET() {
  const startedAt = performance.now()
  const session = await requireAuth()
  if (!session) return unauthorized()
  const readStartedAt = performance.now()
  try {
    const entries = await db.practiceEntry.findMany({
      where: { userId: session.user.id },
      orderBy: { date: 'desc' },
    })
    return timedReadJson(entries, startedAt, readStartedAt)
  } catch (e) {
    console.error('GET practice', e)
    return serverError()
  }
}

export async function POST(req: Request) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    const body = await req.json()
    const subject = typeof body.subject === 'string' ? body.subject : ''
    const chapter = typeof body.chapter === 'string' ? body.chapter.trim() : ''
    if (!SUBJECTS.includes(subject as (typeof SUBJECTS)[number])) return badRequest('Please choose a subject.')
    if (!chapter) return badRequest('Please choose a chapter.')

    const attempted = Math.max(0, Math.round(Number(body.attempted) || 0))
    const correct = Math.max(0, Math.round(Number(body.correct) || 0))
    if (correct > attempted) return badRequest('Correct answers cannot exceed attempted questions.')
    const incorrect = body.incorrect !== undefined ? Math.max(0, Math.round(Number(body.incorrect) || 0)) : attempted - correct
    const date = parseDate(body.date) ?? new Date()

    const entry = await db.practiceEntry.create({
      data: {
        userId: session.user.id,
        date,
        subject,
        chapter,
        topic: typeof body.topic === 'string' && body.topic.trim() ? body.topic.trim().slice(0, 200) : null,
        difficulty: ['EASY', 'MEDIUM', 'HARD'].includes(body.difficulty) ? body.difficulty : 'MEDIUM',
        examCategory: body.examCategory === 'ADVANCED' ? 'ADVANCED' : 'MAIN',
        attempted,
        correct,
        incorrect,
        bookmarked: Boolean(body.bookmarked),
        questionRef: typeof body.questionRef === 'string' && body.questionRef.trim() ? body.questionRef.trim().slice(0, 200) : null,
        notes: typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim().slice(0, 2000) : null,
      },
    })
    return NextResponse.json(entry, { status: 201 })
  } catch (e) {
    console.error('POST practice', e)
    return serverError()
  }
}
