'use server'

import { db } from '@/lib/db'
import { ActionError, assertAuth, serialize, fail } from '@/lib/action-utils'

/** Mirrors PATCH /api/formulas/state — toggle bookmark / revised per user. */
export async function setFormulaState(input: {
  formulaId: string
  bookmarked?: boolean
  revised?: boolean
}): Promise<{ ok: true; bookmarked: boolean; revised: boolean; revisedAt: string | null }> {
  const session = await assertAuth()
  try {
    const formulaId = typeof input.formulaId === 'string' ? input.formulaId : ''
    if (!formulaId) throw new ActionError('formulaId is required')
    const formula = await db.formula.findUnique({ where: { id: formulaId } })
    if (!formula) throw new ActionError('Unknown formula')

    const patch: { bookmarked?: boolean; revised?: boolean; revisedAt?: Date | null } = {}
    if (typeof input.bookmarked === 'boolean') patch.bookmarked = input.bookmarked
    if (typeof input.revised === 'boolean') {
      patch.revised = input.revised
      patch.revisedAt = input.revised ? new Date() : null
    }

    const existing = await db.formulaUserState.findUnique({
      where: { userId_formulaId: { userId: session.user.id, formulaId } },
    })

    const state = existing
      ? await db.formulaUserState.update({ where: { id: existing.id }, data: patch })
      : await db.formulaUserState.create({
          data: {
            userId: session.user.id,
            formulaId,
            bookmarked: patch.bookmarked ?? false,
            revised: patch.revised ?? false,
            revisedAt: patch.revisedAt ?? null,
          },
        })
    return serialize({ ok: true as const, bookmarked: state.bookmarked, revised: state.revised, revisedAt: state.revisedAt })
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}
