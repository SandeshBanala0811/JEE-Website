import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, notFound, parseDate } from '@/lib/api-helpers'

async function getOwned(userId: string, id: string) {
  const e = await db.practiceEntry.findUnique({ where: { id } })
  if (!e || e.userId !== userId) return null
  return e
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await getOwned(session.user.id, id)
    if (!existing) return notFound('Practice entry not found')
    const body = await req.json()

    const attempted = body.attempted !== undefined ? Math.max(0, Math.round(Number(body.attempted) || 0)) : existing.attempted
    const correct = body.correct !== undefined ? Math.max(0, Math.round(Number(body.correct) || 0)) : existing.correct
    if (correct > attempted) return NextResponse.json({ error: 'Correct answers cannot exceed attempted questions.' }, { status: 400 })
    const incorrect =
      body.incorrect !== undefined ? Math.max(0, Math.round(Number(body.incorrect) || 0)) : attempted - correct

    const entry = await db.practiceEntry.update({
      where: { id },
      data: {
        date: body.date !== undefined ? (parseDate(body.date) ?? existing.date) : existing.date,
        subject: typeof body.subject === 'string' && body.subject ? body.subject : existing.subject,
        chapter: typeof body.chapter === 'string' && body.chapter.trim() ? body.chapter.trim() : existing.chapter,
        topic:
          body.topic !== undefined
            ? typeof body.topic === 'string' && body.topic.trim()
              ? body.topic.trim().slice(0, 200)
              : null
            : existing.topic,
        difficulty: ['EASY', 'MEDIUM', 'HARD'].includes(body.difficulty) ? body.difficulty : existing.difficulty,
        examCategory: ['MAIN', 'ADVANCED'].includes(body.examCategory) ? body.examCategory : existing.examCategory,
        attempted,
        correct,
        incorrect,
        bookmarked: body.bookmarked !== undefined ? Boolean(body.bookmarked) : existing.bookmarked,
        questionRef:
          body.questionRef !== undefined
            ? typeof body.questionRef === 'string' && body.questionRef.trim()
              ? body.questionRef.trim().slice(0, 200)
              : null
            : existing.questionRef,
        notes:
          body.notes !== undefined
            ? typeof body.notes === 'string' && body.notes.trim()
              ? body.notes.trim().slice(0, 2000)
              : null
            : existing.notes,
      },
    })
    return NextResponse.json(entry)
  } catch (e) {
    console.error('PATCH practice', e)
    return serverError()
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await getOwned(session.user.id, id)
    if (!existing) return notFound('Practice entry not found')
    await db.practiceEntry.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('DELETE practice', e)
    return serverError()
  }
}
