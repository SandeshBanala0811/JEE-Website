import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, badRequest } from '@/lib/api-helpers'

// Toggle bookmark / revised state for a formula (per user)
export async function PATCH(req: Request) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    const body = await req.json()
    const formulaId = typeof body.formulaId === 'string' ? body.formulaId : ''
    if (!formulaId) return badRequest('formulaId is required')
    const formula = await db.formula.findUnique({ where: { id: formulaId } })
    if (!formula) return badRequest('Unknown formula')

    const patch: { bookmarked?: boolean; revised?: boolean; revisedAt?: Date | null } = {}
    if (typeof body.bookmarked === 'boolean') patch.bookmarked = body.bookmarked
    if (typeof body.revised === 'boolean') {
      patch.revised = body.revised
      patch.revisedAt = body.revised ? new Date() : null
    }

    const existing = await db.formulaUserState.findUnique({
      where: { userId_formulaId: { userId: session.user.id, formulaId } },
    })

    let state
    if (existing) {
      state = await db.formulaUserState.update({ where: { id: existing.id }, data: patch })
    } else {
      state = await db.formulaUserState.create({
        data: { userId: session.user.id, formulaId, bookmarked: patch.bookmarked ?? false, revised: patch.revised ?? false, revisedAt: patch.revisedAt ?? null },
      })
    }
    return NextResponse.json({ ok: true, bookmarked: state.bookmarked, revised: state.revised, revisedAt: state.revisedAt })
  } catch (e) {
    console.error('PATCH formulas/state', e)
    return serverError()
  }
}
