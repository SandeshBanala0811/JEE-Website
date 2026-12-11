import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, badRequest, parseDate, timedReadJson } from '@/lib/api-helpers'
import { GOAL_CATEGORIES } from '@/lib/chapters'

export async function GET() {
  const startedAt = performance.now()
  const session = await requireAuth()
  if (!session) return unauthorized()
  const readStartedAt = performance.now()
  try {
    const goals = await db.goal.findMany({
      where: { userId: session.user.id },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    })
    return timedReadJson(goals, startedAt, readStartedAt)
  } catch (e) {
    console.error('GET goals', e)
    return serverError()
  }
}

export async function POST(req: Request) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    const body = await req.json()
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    if (!title) return badRequest('Goal title is required.')
    if (title.length > 120) return badRequest('Goal title is too long (max 120 characters).')
    const targetValue =
      body.targetValue !== undefined && body.targetValue !== null && Number(body.targetValue) > 0
        ? Math.round(Number(body.targetValue))
        : null

    const goal = await db.goal.create({
      data: {
        userId: session.user.id,
        title: title.slice(0, 120),
        category: GOAL_CATEGORIES.includes(body.category) ? body.category : 'OTHER',
        targetValue,
        currentValue: body.currentValue !== undefined ? Math.max(0, Math.round(Number(body.currentValue) || 0)) : 0,
        unit: typeof body.unit === 'string' && body.unit.trim() ? body.unit.trim().slice(0, 30) : null,
        deadline: body.deadline ? parseDate(body.deadline) : null,
      },
    })
    return NextResponse.json(goal, { status: 201 })
  } catch (e) {
    console.error('POST goals', e)
    return serverError()
  }
}
