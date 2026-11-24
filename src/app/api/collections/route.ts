import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, badRequest } from '@/lib/api-helpers'

export async function GET() {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    const collections = await db.collection.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'asc' },
      include: { items: { select: { formulaId: true } } },
    })
    return NextResponse.json(collections)
  } catch (e) {
    console.error('GET collections', e)
    return serverError()
  }
}

export async function POST(req: Request) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    const body = await req.json()
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (!name) return badRequest('Collection name is required.')
    if (name.length > 60) return badRequest('Collection name is too long (max 60 characters).')
    const count = await db.collection.count({ where: { userId: session.user.id } })
    if (count >= 20) return badRequest('You can have at most 20 collections.')
    const collection = await db.collection.create({
      data: {
        userId: session.user.id,
        name,
        description: typeof body.description === 'string' && body.description.trim() ? body.description.trim().slice(0, 300) : null,
      },
      include: { items: { select: { formulaId: true } } },
    })
    return NextResponse.json(collection, { status: 201 })
  } catch (e) {
    console.error('POST collections', e)
    return serverError()
  }
}
