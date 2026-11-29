'use server'

import { db } from '@/lib/db'
import { parseDate } from '@/lib/api-helpers'
import { ActionError, assertAuth, serialize, fail } from '@/lib/action-utils'
import type { Goal } from '@/lib/types'
import { GOAL_CATEGORIES } from '@/lib/chapters'

/** Mirrors POST /api/goals */
export async function createGoal(body: Record<string, unknown>): Promise<Goal> {
  const session = await assertAuth()
  try {
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    if (!title) throw new ActionError('Goal title is required.')
    if (title.length > 120) throw new ActionError('Goal title is too long (max 120 characters).')
    const targetValue =
      body.targetValue !== undefined && body.targetValue !== null && Number(body.targetValue) > 0
        ? Math.round(Number(body.targetValue))
        : null

    const goal = await db.goal.create({
      data: {
        userId: session.user.id,
        title: title.slice(0, 120),
        category: GOAL_CATEGORIES.includes(body.category as (typeof GOAL_CATEGORIES)[number])
          ? (body.category as (typeof GOAL_CATEGORIES)[number])
          : 'OTHER',
        targetValue,
        currentValue:
          body.currentValue !== undefined ? Math.max(0, Math.round(Number(body.currentValue) || 0)) : 0,
        unit: typeof body.unit === 'string' && body.unit.trim() ? body.unit.trim().slice(0, 30) : null,
        deadline: body.deadline ? parseDate(body.deadline) : null,
      },
    })
    return serialize(goal)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors PATCH /api/goals/[id] */
export async function updateGoal(input: { id: string } & Record<string, unknown>): Promise<Goal> {
  const session = await assertAuth()
  const { id, ...body } = input
  try {
    const existing = await db.goal.findUnique({ where: { id } })
    if (!existing || existing.userId !== session.user.id) throw new ActionError('Goal not found')

    const data: Record<string, unknown> = {
      title:
        body.title !== undefined && typeof body.title === 'string' && body.title.trim()
          ? body.title.trim().slice(0, 120)
          : existing.title,
      category: GOAL_CATEGORIES.includes(body.category as (typeof GOAL_CATEGORIES)[number])
        ? (body.category as (typeof GOAL_CATEGORIES)[number])
        : existing.category,
      targetValue:
        body.targetValue !== undefined
          ? body.targetValue === null || Number(body.targetValue) <= 0
            ? null
            : Math.round(Number(body.targetValue))
          : existing.targetValue,
      currentValue:
        body.currentValue !== undefined
          ? Math.max(0, Math.round(Number(body.currentValue) || 0))
          : existing.currentValue,
      unit:
        body.unit !== undefined
          ? typeof body.unit === 'string' && body.unit.trim()
            ? body.unit.trim().slice(0, 30)
            : null
          : existing.unit,
      deadline:
        body.deadline !== undefined ? (body.deadline ? parseDate(body.deadline) : null) : existing.deadline,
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
    return serialize(goal)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors DELETE /api/goals/[id] */
export async function deleteGoal(id: string): Promise<{ ok: true }> {
  const session = await assertAuth()
  try {
    const existing = await db.goal.findUnique({ where: { id } })
    if (!existing || existing.userId !== session.user.id) throw new ActionError('Goal not found')
    await db.goal.delete({ where: { id } })
    return { ok: true }
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}
