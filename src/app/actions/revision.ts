'use server'

import { db } from '@/lib/db'
import { parseDate } from '@/lib/api-helpers'
import { ActionError, assertAuth, serialize, fail } from '@/lib/action-utils'
import { SUBJECTS } from '@/lib/chapters'
import type { RevisionChapter, RevisionLog } from '@/lib/types'

/** Mirrors PATCH /api/revision/[id] */
export async function updateRevisionChapter(input: {
  id: string
} & Record<string, unknown>): Promise<RevisionChapter> {
  const session = await assertAuth()
  const { id, ...body } = input
  try {
    const existing = await db.revisionChapter.findUnique({ where: { id } })
    if (!existing || existing.userId !== session.user.id) throw new ActionError('Chapter not found')

    const data: Record<string, unknown> = {}
    let bumpRevision = false

    if (body.status !== undefined) {
      if (!['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'].includes(body.status as string)) {
        throw new ActionError('Invalid status.')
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
      data.notes =
        typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim().slice(0, 500) : null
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
    return serialize(chapter)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors POST /api/revision/log */
export async function addRevisionLog(body: {
  subject: string
  chapter: string
  kind?: string
  detail?: string
}): Promise<RevisionLog> {
  const session = await assertAuth()
  try {
    const subject = typeof body.subject === 'string' ? body.subject : ''
    const chapter = typeof body.chapter === 'string' ? body.chapter.trim() : ''
    const kind = ['CHAPTER', 'FORMULA', 'TARGET'].includes(body.kind ?? '') ? body.kind : 'FORMULA'
    if (!SUBJECTS.includes(subject as (typeof SUBJECTS)[number])) throw new ActionError('Invalid subject.')
    if (!chapter) throw new ActionError('Chapter is required.')
    const detail =
      typeof body.detail === 'string' && body.detail.trim() ? body.detail.trim().slice(0, 300) : null

    const log = await db.revisionLog.create({
      data: {
        userId: session.user.id,
        subject,
        chapter,
        kind: kind as 'CHAPTER' | 'FORMULA' | 'TARGET',
        detail,
      },
    })
    return serialize(log)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}
