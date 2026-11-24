import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, notFound } from '@/lib/api-helpers'

async function getOwned(userId: string, id: string) {
  const c = await db.collection.findUnique({ where: { id } })
  if (!c || c.userId !== userId) return null
  return c
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await getOwned(session.user.id, id)
    if (!existing) return notFound('Collection not found')
    const body = await req.json()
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
    return NextResponse.json(collection)
  } catch (e) {
    console.error('PATCH collection', e)
    return serverError()
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await getOwned(session.user.id, id)
    if (!existing) return notFound('Collection not found')
    await db.collection.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('DELETE collection', e)
    return serverError()
  }
}
