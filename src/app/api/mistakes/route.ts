import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, badRequest, parseDate, timedReadJson } from '@/lib/api-helpers'
import { SUBJECTS, MISTAKE_TYPES } from '@/lib/chapters'

export async function GET() {
  const startedAt = performance.now()
  const session = await requireAuth()
  if (!session) return unauthorized()
  const readStartedAt = performance.now()
  try {
    const mistakes = await db.mistake.findMany({
      where: { userId: session.user.id },
      orderBy: { date: 'desc' },
    })
    return timedReadJson(mistakes, startedAt, readStartedAt)
  } catch (e) {
    console.error('GET mistakes', e)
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
    const description = typeof body.description === 'string' ? body.description.trim() : ''
    if (!SUBJECTS.includes(subject as (typeof SUBJECTS)[number])) return badRequest('Please choose a subject.')
    if (!chapter) return badRequest('Please choose a chapter.')
    if (!description) return badRequest('Please describe what went wrong.')

    const mistake = await db.mistake.create({
      data: {
        userId: session.user.id,
        date: parseDate(body.date) ?? new Date(),
        subject,
        chapter,
        questionRef: typeof body.questionRef === 'string' && body.questionRef.trim() ? body.questionRef.trim().slice(0, 200) : null,
        type: MISTAKE_TYPES.includes(body.type) ? body.type : 'CONCEPTUAL',
        description: description.slice(0, 2000),
        solution: typeof body.solution === 'string' && body.solution.trim() ? body.solution.trim().slice(0, 2000) : null,
        source: ['MOCK', 'PRACTICE'].includes(body.source) ? body.source : null,
        status: 'OPEN',
      },
    })
    return NextResponse.json(mistake, { status: 201 })
  } catch (e) {
    console.error('POST mistakes', e)
    return serverError()
  }
}
