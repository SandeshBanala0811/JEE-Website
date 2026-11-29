'use server'

import { db } from '@/lib/db'
import { parseDate } from '@/lib/api-helpers'
import { ActionError, assertAuth, serialize, fail } from '@/lib/action-utils'
import { SUBJECTS } from '@/lib/chapters'
import type { PracticeEntry } from '@/lib/types'

/** Mirrors POST /api/practice */
export async function createPractice(body: Record<string, unknown>): Promise<PracticeEntry> {
  const session = await assertAuth()
  try {
    const subject = typeof body.subject === 'string' ? body.subject : ''
    const chapter = typeof body.chapter === 'string' ? body.chapter.trim() : ''
    if (!SUBJECTS.includes(subject as (typeof SUBJECTS)[number])) {
      throw new ActionError('Please choose a subject.')
    }
    if (!chapter) throw new ActionError('Please choose a chapter.')

    const attempted = Math.max(0, Math.round(Number(body.attempted) || 0))
    const correct = Math.max(0, Math.round(Number(body.correct) || 0))
    if (correct > attempted) {
      throw new ActionError('Correct answers cannot exceed attempted questions.')
    }
    const incorrect =
      body.incorrect !== undefined
        ? Math.max(0, Math.round(Number(body.incorrect) || 0))
        : attempted - correct
    const date = parseDate(body.date) ?? new Date()

    const entry = await db.practiceEntry.create({
      data: {
        userId: session.user.id,
        date,
        subject: subject as (typeof SUBJECTS)[number],
        chapter,
        topic:
          typeof body.topic === 'string' && body.topic.trim() ? body.topic.trim().slice(0, 200) : null,
        difficulty: ['EASY', 'MEDIUM', 'HARD'].includes(body.difficulty as string)
          ? (body.difficulty as 'EASY' | 'MEDIUM' | 'HARD')
          : 'MEDIUM',
        examCategory: body.examCategory === 'ADVANCED' ? 'ADVANCED' : 'MAIN',
        attempted,
        correct,
        incorrect,
        bookmarked: Boolean(body.bookmarked),
        questionRef:
          typeof body.questionRef === 'string' && body.questionRef.trim()
            ? body.questionRef.trim().slice(0, 200)
            : null,
        notes:
          typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim().slice(0, 2000) : null,
      },
    })
    return serialize(entry)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors PATCH /api/practice/[id] */
export async function updatePractice(input: { id: string } & Record<string, unknown>): Promise<PracticeEntry> {
  const session = await assertAuth()
  const { id, ...body } = input
  try {
    const existing = await db.practiceEntry.findUnique({ where: { id } })
    if (!existing || existing.userId !== session.user.id) throw new ActionError('Practice entry not found')

    const attempted =
      body.attempted !== undefined ? Math.max(0, Math.round(Number(body.attempted) || 0)) : existing.attempted
    const correct =
      body.correct !== undefined ? Math.max(0, Math.round(Number(body.correct) || 0)) : existing.correct
    if (correct > attempted) {
      throw new ActionError('Correct answers cannot exceed attempted questions.')
    }
    const incorrect =
      body.incorrect !== undefined
        ? Math.max(0, Math.round(Number(body.incorrect) || 0))
        : attempted - correct

    const entry = await db.practiceEntry.update({
      where: { id },
      data: {
        date: body.date !== undefined ? (parseDate(body.date) ?? existing.date) : existing.date,
        subject:
          typeof body.subject === 'string' && body.subject
            ? (body.subject as (typeof SUBJECTS)[number])
            : existing.subject,
        chapter:
          typeof body.chapter === 'string' && body.chapter.trim() ? body.chapter.trim() : existing.chapter,
        topic:
          body.topic !== undefined
            ? typeof body.topic === 'string' && body.topic.trim()
              ? body.topic.trim().slice(0, 200)
              : null
            : existing.topic,
        difficulty: ['EASY', 'MEDIUM', 'HARD'].includes(body.difficulty as string)
          ? (body.difficulty as 'EASY' | 'MEDIUM' | 'HARD')
          : existing.difficulty,
        examCategory: ['MAIN', 'ADVANCED'].includes(body.examCategory as string)
          ? (body.examCategory as 'MAIN' | 'ADVANCED')
          : existing.examCategory,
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
    return serialize(entry)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors DELETE /api/practice/[id] */
export async function deletePractice(id: string): Promise<{ ok: true }> {
  const session = await assertAuth()
  try {
    const existing = await db.practiceEntry.findUnique({ where: { id } })
    if (!existing || existing.userId !== session.user.id) throw new ActionError('Practice entry not found')
    await db.practiceEntry.delete({ where: { id } })
    return { ok: true }
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}
