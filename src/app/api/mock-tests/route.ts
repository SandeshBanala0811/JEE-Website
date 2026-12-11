import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, parseDate, timedReadJson } from '@/lib/api-helpers'

export async function GET() {
  const startedAt = performance.now()
  const session = await requireAuth()
  if (!session) return unauthorized()
  const readStartedAt = performance.now()
  try {
    const tests = await db.mockTest.findMany({
      where: { userId: session.user.id },
      orderBy: { date: 'desc' },
    })
    return timedReadJson(tests, startedAt, readStartedAt)
  } catch (e) {
    console.error('GET mock-tests', e)
    return serverError()
  }
}

export async function POST(req: Request) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    const body = await req.json()
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const date = parseDate(body.date)
    const examType = body.examType === 'ADVANCED' ? 'ADVANCED' : 'MAIN'
    if (!name) return NextResponse.json({ error: 'Test name is required.' }, { status: 400 })
    if (!date) return NextResponse.json({ error: 'A valid test date is required.' }, { status: 400 })

    const maxPerSubject = Math.max(10, Math.min(1000, Number(body.maxPerSubject) || 100))
    const physics = Math.max(-maxPerSubject, Math.min(maxPerSubject, Number(body.physics) || 0))
    const chemistry = Math.max(-maxPerSubject, Math.min(maxPerSubject, Number(body.chemistry) || 0))
    const math = Math.max(-maxPerSubject, Math.min(maxPerSubject, Number(body.math) || 0))
    const attempted = Math.max(0, Math.round(Number(body.attempted) || 0))
    const correct = Math.max(0, Math.round(Number(body.correct) || 0))
    const incorrect = Math.max(0, Math.round(Number(body.incorrect) || 0))
    const unattempted = Math.max(0, Math.round(Number(body.unattempted) || 0))
    if (correct > attempted) return NextResponse.json({ error: 'Correct answers cannot exceed attempted questions.' }, { status: 400 })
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
        remarks: typeof body.remarks === 'string' && body.remarks.trim() ? body.remarks.trim().slice(0, 2000) : null,
      },
    })
    return NextResponse.json(test, { status: 201 })
  } catch (e) {
    console.error('POST mock-tests', e)
    return serverError()
  }
}
