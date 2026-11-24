import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, notFound, parseDate } from '@/lib/api-helpers'
import { MISTAKE_TYPES } from '@/lib/chapters'

async function getOwned(userId: string, id: string) {
  const m = await db.mistake.findUnique({ where: { id } })
  if (!m || m.userId !== userId) return null
  return m
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await getOwned(session.user.id, id)
    if (!existing) return notFound('Mistake not found')
    const body = await req.json()

    const data: Record<string, unknown> = {
      date: body.date !== undefined ? (parseDate(body.date) ?? existing.date) : existing.date,
      subject: typeof body.subject === 'string' && body.subject ? body.subject : existing.subject,
      chapter: typeof body.chapter === 'string' && body.chapter.trim() ? body.chapter.trim() : existing.chapter,
      questionRef:
        body.questionRef !== undefined
          ? typeof body.questionRef === 'string' && body.questionRef.trim()
            ? body.questionRef.trim().slice(0, 200)
            : null
          : existing.questionRef,
      type: MISTAKE_TYPES.includes(body.type) ? body.type : existing.type,
      description:
        body.description !== undefined && typeof body.description === 'string' && body.description.trim()
          ? body.description.trim().slice(0, 2000)
          : existing.description,
      solution:
        body.solution !== undefined
          ? typeof body.solution === 'string' && body.solution.trim()
            ? body.solution.trim().slice(0, 2000)
            : null
          : existing.solution,
      source: ['MOCK', 'PRACTICE', null].includes(body.source) ? body.source : existing.source,
    }

    if (body.status !== undefined) {
      if (!['OPEN', 'RESOLVED'].includes(body.status)) return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })
      data.status = body.status
      data.resolvedAt = body.status === 'RESOLVED' ? (existing.resolvedAt ?? new Date()) : null
    }

    const mistake = await db.mistake.update({ where: { id }, data })
    return NextResponse.json(mistake)
  } catch (e) {
    console.error('PATCH mistake', e)
    return serverError()
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await getOwned(session.user.id, id)
    if (!existing) return notFound('Mistake not found')
    await db.mistake.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('DELETE mistake', e)
    return serverError()
  }
}
