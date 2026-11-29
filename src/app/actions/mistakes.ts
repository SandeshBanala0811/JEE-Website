'use server'

import { db } from '@/lib/db'
import { parseDate } from '@/lib/api-helpers'
import { ActionError, assertAuth, serialize, fail } from '@/lib/action-utils'
import { SUBJECTS, MISTAKE_TYPES } from '@/lib/chapters'
import type { Mistake } from '@/lib/types'

/** Mirrors POST /api/mistakes */
export async function createMistake(body: Record<string, unknown>): Promise<Mistake> {
  const session = await assertAuth()
  try {
    const subject = typeof body.subject === 'string' ? body.subject : ''
    const chapter = typeof body.chapter === 'string' ? body.chapter.trim() : ''
    const description = typeof body.description === 'string' ? body.description.trim() : ''
    if (!SUBJECTS.includes(subject as (typeof SUBJECTS)[number])) {
      throw new ActionError('Please choose a subject.')
    }
    if (!chapter) throw new ActionError('Please choose a chapter.')
    if (!description) throw new ActionError('Please describe what went wrong.')

    const mistake = await db.mistake.create({
      data: {
        userId: session.user.id,
        date: parseDate(body.date) ?? new Date(),
        subject: subject as (typeof SUBJECTS)[number],
        chapter,
        questionRef:
          typeof body.questionRef === 'string' && body.questionRef.trim()
            ? body.questionRef.trim().slice(0, 200)
            : null,
        type: MISTAKE_TYPES.includes(body.type as (typeof MISTAKE_TYPES)[number])
          ? (body.type as (typeof MISTAKE_TYPES)[number])
          : 'CONCEPTUAL',
        description: description.slice(0, 2000),
        solution:
          typeof body.solution === 'string' && body.solution.trim()
            ? body.solution.trim().slice(0, 2000)
            : null,
        source: ['MOCK', 'PRACTICE'].includes(body.source as string)
          ? (body.source as 'MOCK' | 'PRACTICE')
          : null,
        status: 'OPEN',
      },
    })
    return serialize(mistake)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors PATCH /api/mistakes/[id] */
export async function updateMistake(input: { id: string } & Record<string, unknown>): Promise<Mistake> {
  const session = await assertAuth()
  const { id, ...body } = input
  try {
    const existing = await db.mistake.findUnique({ where: { id } })
    if (!existing || existing.userId !== session.user.id) throw new ActionError('Mistake not found')

    const data: Record<string, unknown> = {
      date: body.date !== undefined ? (parseDate(body.date) ?? existing.date) : existing.date,
      subject:
        typeof body.subject === 'string' && body.subject
          ? (body.subject as (typeof SUBJECTS)[number])
          : existing.subject,
      chapter:
        typeof body.chapter === 'string' && body.chapter.trim() ? body.chapter.trim() : existing.chapter,
      questionRef:
        body.questionRef !== undefined
          ? typeof body.questionRef === 'string' && body.questionRef.trim()
            ? body.questionRef.trim().slice(0, 200)
            : null
          : existing.questionRef,
      type: MISTAKE_TYPES.includes(body.type as (typeof MISTAKE_TYPES)[number])
        ? (body.type as (typeof MISTAKE_TYPES)[number])
        : existing.type,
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
      source: ['MOCK', 'PRACTICE', null].includes(body.source as string | null)
        ? (body.source as 'MOCK' | 'PRACTICE' | null)
        : existing.source,
    }

    if (body.status !== undefined) {
      if (!['OPEN', 'RESOLVED'].includes(body.status as string)) {
        throw new ActionError('Invalid status.')
      }
      data.status = body.status
      data.resolvedAt = body.status === 'RESOLVED' ? (existing.resolvedAt ?? new Date()) : null
    }

    const mistake = await db.mistake.update({ where: { id }, data })
    return serialize(mistake)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors DELETE /api/mistakes/[id] */
export async function deleteMistake(id: string): Promise<{ ok: true }> {
  const session = await assertAuth()
  try {
    const existing = await db.mistake.findUnique({ where: { id } })
    if (!existing || existing.userId !== session.user.id) throw new ActionError('Mistake not found')
    await db.mistake.delete({ where: { id } })
    return { ok: true }
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}
