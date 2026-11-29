import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, notFound, parseDate } from '@/lib/api-helpers'

// Update a revision chapter: status, target date, formula flag, notes.
// Registering a completion automatically bumps revisionCount + writes a log.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await db.revisionChapter.findUnique({ where: { id } })
    if (!existing || existing.userId !== session.user.id) return notFound('Chapter not found')
    const body = await req.json()

    const data: Record<string, unknown> = {}
    let bumpRevision = false

    if (body.status !== undefined) {
      if (!['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'].includes(body.status)) {
        return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })
      }
      data.status = body.status
      if (body.status === 'COMPLETED' && existing.status !== 'COMPLETED') bumpRevision = true
      if (body.status === 'NOT_STARTED') {
        data.revisionCount = 0
        data.lastRevisedAt = null
        data.formulaRevised = false
      }
    }
    if (body.targetDate !== undefined) {
      const d = body.targetDate ? parseDate(body.targetDate) : null
      data.targetDate = d
      if (d) {
        await db.revisionLog.create({
          data: {
            userId: session.user.id,
            subject: existing.subject,
            chapter: existing.chapter,
            kind: 'TARGET',
            detail: `Target set for ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`,
          },
        })
      }
    }
    if (body.formulaRevised !== undefined) {
      data.formulaRevised = Boolean(body.formulaRevised)
      if (data.formulaRevised === true && !existing.formulaRevised) {
        await db.revisionLog.create({
          data: {
            userId: session.user.id,
            subject: existing.subject,
            chapter: existing.chapter,
            kind: 'FORMULA',
            detail: 'Formula sheet revised',
          },
        })
        if (!bumpRevision && existing.revisionCount === 0) data.lastRevisedAt = new Date()
      }
    }
    if (body.notes !== undefined) {
      data.notes = typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim().slice(0, 500) : null
    }
    if (bumpRevision) {
      data.revisionCount = existing.revisionCount + 1
      data.lastRevisedAt = new Date()
      await db.revisionLog.create({
        data: {
          userId: session.user.id,
          subject: existing.subject,
          chapter: existing.chapter,
          kind: 'CHAPTER',
          detail: `Revision #${existing.revisionCount + 1} completed`,
        },
      })
    }

    const chapter = await db.revisionChapter.update({ where: { id }, data })
    return NextResponse.json(chapter)
  } catch (e) {
    console.error('PATCH revision chapter', e)
    return serverError()
  }
}
