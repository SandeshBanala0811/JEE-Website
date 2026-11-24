import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, notFound, parseDate } from '@/lib/api-helpers'
import { GOAL_CATEGORIES } from '@/lib/chapters'

async function getOwned(userId: string, id: string) {
  const g = await db.goal.findUnique({ where: { id } })
  if (!g || g.userId !== userId) return null
  return g
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await getOwned(session.user.id, id)
    if (!existing) return notFound('Goal not found')
    const body = await req.json()

    const data: Record<string, unknown> = {
      title:
        body.title !== undefined && typeof body.title === 'string' && body.title.trim()
          ? body.title.trim().slice(0, 120)
          : existing.title,
      category: GOAL_CATEGORIES.includes(body.category) ? body.category : existing.category,
      targetValue:
        body.targetValue !== undefined
          ? body.targetValue === null || Number(body.targetValue) <= 0
            ? null
            : Math.round(Number(body.targetValue))
          : existing.targetValue,
      currentValue: body.currentValue !== undefined ? Math.max(0, Math.round(Number(body.currentValue) || 0)) : existing.currentValue,
      unit:
        body.unit !== undefined
          ? typeof body.unit === 'string' && body.unit.trim()
            ? body.unit.trim().slice(0, 30)
            : null
          : existing.unit,
      deadline: body.deadline !== undefined ? (body.deadline ? parseDate(body.deadline) : null) : existing.deadline,
    }

    // Auto-complete when target reached (only if a target exists)
    const target = (data.targetValue as number | null) ?? existing.targetValue
    const current = (data.currentValue as number) ?? existing.currentValue
    if (target && current >= target) {
      data.status = 'COMPLETED'
      data.completedAt = existing.completedAt ?? new Date()
    } else if (target && current < target && existing.status === 'COMPLETED') {
      data.status = 'ACTIVE'
      data.completedAt = null
    }

    const goal = await db.goal.update({ where: { id }, data })
    return NextResponse.json(goal)
  } catch (e) {
    console.error('PATCH goal', e)
    return serverError()
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await getOwned(session.user.id, id)
    if (!existing) return notFound('Goal not found')
    await db.goal.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('DELETE goal', e)
    return serverError()
  }
}
