import { NextResponse } from 'next/server'
import { examTypeOf, scoreMock, validateScoring } from '@/lib/mock-scoring'
import { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, notFound, parseDate } from '@/lib/api-helpers'

async function getOwned(userId: string, id: string) {
  const test = await db.mockTest.findUnique({ where: { id } })
  if (!test || test.userId !== userId) return null
  return test
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const test = await getOwned(session.user.id, id)
    if (!test) return notFound('Mock test not found')
    return NextResponse.json(test)
  } catch (e) {
    console.error('GET mock-test', e)
    return serverError()
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await getOwned(session.user.id, id)
    if (!existing) return notFound('Mock test not found')
    const body = await req.json()

    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name
    const date = parseDate(body.date) ?? existing.date
    const examType = examTypeOf(body.examType) ?? examTypeOf(existing.examType) ?? 'MAIN'
    const scoring = validateScoring(examType, body.scoring ?? existing.scoring)
    if (examType !== 'MAIN' && examType !== 'ADVANCED' && !scoring) {
      return NextResponse.json({ error: 'Check the exam name, marking rules and question counts.' }, { status: 400 })
    }
    const derived = scoring ? scoreMock(scoring) : null
    const maxPerSubject = body.maxPerSubject !== undefined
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
    if (!derived && correct > attempted) return NextResponse.json({ error: 'Correct answers cannot exceed attempted questions.' }, { status: 400 })
    const timeTaken = body.timeTaken !== undefined ? Math.max(1, Math.min(600, Math.round(Number(body.timeTaken) || 1))) : existing.timeTaken

    const test = await db.mockTest.update({
      where: { id },
      data: {
        name,
        date,
        examType,
        scoring: scoring ?? Prisma.DbNull,
        physics: derived?.physics ?? physics,
        chemistry: derived?.chemistry ?? chemistry,
        math: derived?.math ?? math,
        maxPerSubject,
        attempted: derived?.attempted ?? attempted,
        correct: derived?.correct ?? correct,
        incorrect: derived?.incorrect ?? incorrect,
        unattempted: derived?.unattempted ?? unattempted,
        timeTaken,
        remarks:
          body.remarks !== undefined
            ? typeof body.remarks === 'string' && body.remarks.trim()
              ? body.remarks.trim().slice(0, 2000)
              : null
            : existing.remarks,
      },
    })
    return NextResponse.json(test)
  } catch (e) {
    console.error('PATCH mock-test', e)
    return serverError()
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await getOwned(session.user.id, id)
    if (!existing) return notFound('Mock test not found')
    await db.mockTest.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('DELETE mock-test', e)
    return serverError()
  }
}
