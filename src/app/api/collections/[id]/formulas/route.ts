import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, notFound, badRequest } from '@/lib/api-helpers'

async function getOwned(userId: string, id: string) {
  const c = await db.collection.findUnique({ where: { id } })
  if (!c || c.userId !== userId) return null
  return c
}

// Add a formula to a collection
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const collection = await getOwned(session.user.id, id)
    if (!collection) return notFound('Collection not found')
    const body = await req.json()
    const formulaId = typeof body.formulaId === 'string' ? body.formulaId : ''
    if (!formulaId) return badRequest('formulaId is required')
    const formula = await db.formula.findUnique({ where: { id: formulaId } })
    if (!formula) return badRequest('Unknown formula')

    const item = await db.collectionItem.upsert({
      where: { collectionId_formulaId: { collectionId: id, formulaId } },
      update: {},
      create: { collectionId: id, formulaId },
    })
    return NextResponse.json({ ok: true, item }, { status: 201 })
  } catch (e) {
    console.error('POST collection formula', e)
    return serverError()
  }
}

// Remove a formula from a collection (formulaId passed as query param)
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const collection = await getOwned(session.user.id, id)
    if (!collection) return notFound('Collection not found')
    const { searchParams } = new URL(req.url)
    const formulaId = searchParams.get('formulaId') ?? ''
    if (!formulaId) return badRequest('formulaId is required')
    await db.collectionItem.deleteMany({ where: { collectionId: id, formulaId } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('DELETE collection formula', e)
    return serverError()
  }
}
