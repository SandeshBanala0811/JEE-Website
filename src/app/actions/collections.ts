'use server'

import { db } from '@/lib/db'
import { ActionError, assertAuth, serialize, fail } from '@/lib/action-utils'
import type { FormulaCollection } from '@/lib/types'

/** Mirrors POST /api/collections */
export async function createCollection(body: {
  name: string
  description?: string
}): Promise<FormulaCollection> {
  const session = await assertAuth()
  try {
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (!name) throw new ActionError('Collection name is required.')
    if (name.length > 60) throw new ActionError('Collection name is too long (max 60 characters).')
    const count = await db.collection.count({ where: { userId: session.user.id } })
    if (count >= 20) throw new ActionError('You can have at most 20 collections.')
    const collection = await db.collection.create({
      data: {
        userId: session.user.id,
        name,
        description:
          typeof body.description === 'string' && body.description.trim()
            ? body.description.trim().slice(0, 300)
            : null,
      },
      include: { items: { select: { formulaId: true } } },
    })
    return serialize(collection)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors PATCH /api/collections/[id] */
export async function updateCollection(input: {
  id: string
  name?: string
  description?: string | null
}): Promise<FormulaCollection> {
  const session = await assertAuth()
  const { id, ...body } = input
  try {
    const existing = await db.collection.findUnique({ where: { id } })
    if (!existing || existing.userId !== session.user.id) throw new ActionError('Collection not found')
    const collection = await db.collection.update({
      where: { id },
      data: {
        name: typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 60) : existing.name,
        description:
          body.description !== undefined
            ? typeof body.description === 'string' && body.description.trim()
              ? body.description.trim().slice(0, 300)
              : null
            : existing.description,
      },
      include: { items: { select: { formulaId: true } } },
    })
    return serialize(collection)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors DELETE /api/collections/[id] */
export async function deleteCollection(id: string): Promise<{ ok: true }> {
  const session = await assertAuth()
  try {
    const existing = await db.collection.findUnique({ where: { id } })
    if (!existing || existing.userId !== session.user.id) throw new ActionError('Collection not found')
    await db.collection.delete({ where: { id } })
    return { ok: true }
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors POST /api/collections/[id]/formulas */
export async function addToCollection(input: {
  collectionId: string
  formulaId: string
}): Promise<{ ok: true }> {
  const session = await assertAuth()
  try {
    const { collectionId, formulaId } = input
    const collection = await db.collection.findUnique({ where: { id: collectionId } })
    if (!collection || collection.userId !== session.user.id) throw new ActionError('Collection not found')
    if (!formulaId) throw new ActionError('formulaId is required')
    const formula = await db.formula.findUnique({ where: { id: formulaId } })
    if (!formula) throw new ActionError('Unknown formula')
    await db.collectionItem.upsert({
      where: { collectionId_formulaId: { collectionId, formulaId } },
      update: {},
      create: { collectionId, formulaId },
    })
    return { ok: true }
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors DELETE /api/collections/[id]/formulas */
export async function removeFromCollection(input: {
  collectionId: string
  formulaId: string
}): Promise<{ ok: true }> {
  const session = await assertAuth()
  try {
    const { collectionId, formulaId } = input
    const collection = await db.collection.findUnique({ where: { id: collectionId } })
    if (!collection || collection.userId !== session.user.id) throw new ActionError('Collection not found')
    if (!formulaId) throw new ActionError('formulaId is required')
    await db.collectionItem.deleteMany({ where: { collectionId, formulaId } })
    return { ok: true }
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}
