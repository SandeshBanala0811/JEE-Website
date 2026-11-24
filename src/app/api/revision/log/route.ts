import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, badRequest } from '@/lib/api-helpers'
import { SUBJECTS } from '@/lib/chapters'

// Standalone revision log entry (e.g. formula-only revision without chapter status change)
export async function POST(req: Request) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    const body = await req.json()
    const subject = typeof body.subject === 'string' ? body.subject : ''
    const chapter = typeof body.chapter === 'string' ? body.chapter.trim() : ''
    const kind = ['CHAPTER', 'FORMULA', 'TARGET'].includes(body.kind) ? body.kind : 'FORMULA'
    if (!SUBJECTS.includes(subject as (typeof SUBJECTS)[number])) return badRequest('Invalid subject.')
    if (!chapter) return badRequest('Chapter is required.')
    const detail = typeof body.detail === 'string' && body.detail.trim() ? body.detail.trim().slice(0, 300) : null

    const log = await db.revisionLog.create({
      data: { userId: session.user.id, subject, chapter, kind, detail },
    })
    return NextResponse.json(log, { status: 201 })
  } catch (e) {
    console.error('POST revision log', e)
    return serverError()
  }
}
