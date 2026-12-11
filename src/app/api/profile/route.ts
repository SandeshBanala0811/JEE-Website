import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, badRequest, parseDate, timedReadJson } from '@/lib/api-helpers'

export async function GET() {
  const startedAt = performance.now()
  const session = await requireAuth()
  if (!session) return unauthorized()
  const readStartedAt = performance.now()
  try {
    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        examTarget: true,
        examDateMain: true,
        examDateAdvanced: true,
        createdAt: true,
      },
    })
    if (!user) return unauthorized()
    return timedReadJson(user, startedAt, readStartedAt)
  } catch (e) {
    console.error('GET profile', e)
    return serverError()
  }
}

export async function PATCH(req: Request) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    const body = await req.json()
    const data: Record<string, unknown> = {}
    if (body.name !== undefined) {
      const name = typeof body.name === 'string' ? body.name.trim() : ''
      if (!name) return badRequest('Name cannot be empty.')
      data.name = name.slice(0, 60)
    }
    if (body.examTarget !== undefined) {
      if (!['MAIN', 'ADVANCED', 'BOTH'].includes(body.examTarget)) return badRequest('Invalid exam target.')
      data.examTarget = body.examTarget
    }
    if (body.examDateMain !== undefined) {
      data.examDateMain = body.examDateMain ? parseDate(body.examDateMain) : null
    }
    if (body.examDateAdvanced !== undefined) {
      data.examDateAdvanced = body.examDateAdvanced ? parseDate(body.examDateAdvanced) : null
    }
    const user = await db.user.update({
      where: { id: session.user.id },
      data,
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        examTarget: true,
        examDateMain: true,
        examDateAdvanced: true,
        createdAt: true,
      },
    })
    return NextResponse.json(user)
  } catch (e) {
    console.error('PATCH profile', e)
    return serverError()
  }
}
