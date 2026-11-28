'use server'

import { db } from '@/lib/db'
import { parseDate } from '@/lib/api-helpers'
import { ActionError, assertAuth, serialize, fail } from '@/lib/action-utils'
import type { Profile } from '@/lib/types'

/** Mirrors PATCH /api/profile */
export async function updateProfile(patch: Record<string, unknown>): Promise<Profile> {
  const session = await assertAuth()
  try {
    const data: Record<string, unknown> = {}
    if (patch.name !== undefined) {
      const name = typeof patch.name === 'string' ? patch.name.trim() : ''
      if (!name) throw new ActionError('Name cannot be empty.')
      data.name = name.slice(0, 60)
    }
    if (patch.examTarget !== undefined) {
      if (!['MAIN', 'ADVANCED', 'BOTH'].includes(patch.examTarget as string)) {
        throw new ActionError('Invalid exam target.')
      }
      data.examTarget = patch.examTarget
    }
    if (patch.examDateMain !== undefined) {
      data.examDateMain = patch.examDateMain ? parseDate(patch.examDateMain) : null
    }
    if (patch.examDateAdvanced !== undefined) {
      data.examDateAdvanced = patch.examDateAdvanced ? parseDate(patch.examDateAdvanced) : null
    }
    const user = await db.user.update({
      where: { id: session.user.id },
      data,
      select: {
        id: true,
        name: true,
        username: true,
        examTarget: true,
        examDateMain: true,
        examDateAdvanced: true,
        createdAt: true,
      },
    })
    return serialize(user)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}
