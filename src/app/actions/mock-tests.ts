'use server'

import { db } from '@/lib/db'
import { parseDate } from '@/lib/api-helpers'
import { ActionError, assertAuth, serialize, fail } from '@/lib/action-utils'
import type { MockTest } from '@/lib/types'

/** Mirrors POST /api/mock-tests */
export async function createMockTest(body: Record<string, unknown>): Promise<MockTest> {
  const session = await assertAuth()
  try {
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const date = parseDate(body.date)
    const examType = body.examType === 'ADVANCED' ? 'ADVANCED' : 'MAIN'
    if (!name) throw new ActionError('Test name is required.')
    if (!date) throw new ActionError('A valid test date is required.')

    const maxPerSubject = Math.max(10, Math.min(1000, Number(body.maxPerSubject) || 100))
    const physics = Math.max(-maxPerSubject, Math.min(maxPerSubject, Number(body.physics) || 0))
    const chemistry = Math.max(-maxPerSubject, Math.min(maxPerSubject, Number(body.chemistry) || 0))
    const math = Math.max(-maxPerSubject, Math.min(maxPerSubject, Number(body.math) || 0))
    const attempted = Math.max(0, Math.round(Number(body.attempted) || 0))
    const correct = Math.max(0, Math.round(Number(body.correct) || 0))
    const incorrect = Math.max(0, Math.round(Number(body.incorrect) || 0))
    const unattempted = Math.max(0, Math.round(Number(body.unattempted) || 0))
    if (correct > attempted) {
      throw new ActionError('Correct answers cannot exceed attempted questions.')
    }
    const timeTaken = Math.max(1, Math.min(600, Math.round(Number(body.timeTaken) || 180)))

    const test = await db.mockTest.create({
      data: {
        userId: session.user.id,
        name,
        date,
        examType,
        physics,
        chemistry,
        math,
        maxPerSubject,
        attempted,
        correct,
        incorrect,
        unattempted,
        timeTaken,
        remarks:
          typeof body.remarks === 'string' && body.remarks.trim()
            ? body.remarks.trim().slice(0, 2000)
            : null,
      },
    })
    return serialize(test)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors PATCH /api/mock-tests/[id] */
export async function updateMockTest(input: { id: string } & Record<string, unknown>): Promise<MockTest> {
  const session = await assertAuth()
  const { id, ...body } = input
  try {
    const existing = await db.mockTest.findUnique({ where: { id } })
    if (!existing || existing.userId !== session.user.id) throw new ActionError('Mock test not found')

    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name
    const date = parseDate(body.date) ?? existing.date
    const examType =
      body.examType === 'ADVANCED' || body.examType === 'MAIN'
        ? body.examType
        : existing.examType
    const maxPerSubject =
      body.maxPerSubject !== undefined
        ? Math.max(10, Math.min(1000, Number(body.maxPerSubject) || 100))
        : existing.maxPerSubject
    const num = (field: string, prev: number, lo: number, hi: number) =>
      body[field] !== undefined ? Math.max(lo, Math.min(hi, Number(body[field]) || 0)) : prev
    const physics = num('physics', existing.physics, -maxPerSubject, maxPerSubject)
    const chemistry = num('chemistry', existing.chemistry, -maxPerSubject, maxPerSubject)
    const math = num('math', existing.math, -maxPerSubject, maxPerSubject)
    const attempted = num('attempted', existing.attempted, 0, 1000)
    const correct = num('correct', existing.correct, 0, 1000)
    const incorrect = num('incorrect', existing.incorrect, 0, 1000)
    const unattempted = num('unattempted', existing.unattempted, 0, 1000)
    if (correct > attempted) {
      throw new ActionError('Correct answers cannot exceed attempted questions.')
    }
    const timeTaken =
      body.timeTaken !== undefined
        ? Math.max(1, Math.min(600, Math.round(Number(body.timeTaken) || 1)))
        : existing.timeTaken

    const test = await db.mockTest.update({
      where: { id },
      data: {
        name,
        date,
        examType,
        physics,
        chemistry,
        math,
        maxPerSubject,
        attempted,
        correct,
        incorrect,
        unattempted,
        timeTaken,
        remarks:
          body.remarks !== undefined
            ? typeof body.remarks === 'string' && body.remarks.trim()
              ? body.remarks.trim().slice(0, 2000)
              : null
            : existing.remarks,
      },
    })
    return serialize(test)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors DELETE /api/mock-tests/[id] */
export async function deleteMockTest(id: string): Promise<{ ok: true }> {
  const session = await assertAuth()
  try {
    const existing = await db.mockTest.findUnique({ where: { id } })
    if (!existing || existing.userId !== session.user.id) throw new ActionError('Mock test not found')
    await db.mockTest.delete({ where: { id } })
    return { ok: true }
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}
