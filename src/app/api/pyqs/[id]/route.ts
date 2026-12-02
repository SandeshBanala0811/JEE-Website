import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, notFound } from '@/lib/api-helpers'
import { PYQ_SELECT, normalizeSubject, normalizeExam, normalizeYear, PYQ_SUBJECTS } from '@/lib/pyq-helpers'
import { isAdminUser } from '@/lib/visibility'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await db.pYQ.findUnique({ where: { id } })
    if (!existing) return notFound('Paper not found')

    // Private uploads: only the uploader (or an admin) may edit a paper.
    // Global content (no uploader) is admin-managed.
    if (!(await isAdminUser(session.user!.id)) && existing.uploaderId !== session.user!.id) {
      return NextResponse.json({ error: 'Only the uploader or an admin can edit this.' }, { status: 403 })
    }

    const body = (await req.json()) as Record<string, unknown>

    const data: Record<string, unknown> = {
      title:
        typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 160) : existing.title,
      subject:
        typeof body.subject === 'string' && PYQ_SUBJECTS.includes(body.subject) ? body.subject : existing.subject,
      year: body.year !== undefined ? normalizeYear(body.year) : existing.year,
      exam: body.exam !== undefined ? normalizeExam(body.exam, existing.exam) : existing.exam,
      description:
        body.description !== undefined
          ? typeof body.description === 'string' && body.description.trim()
            ? body.description.trim().slice(0, 300)
            : null
          : existing.description,
    }

    const pyq = await db.pYQ.update({ where: { id }, data, select: PYQ_SELECT })
    return NextResponse.json(pyq)
  } catch (e) {
    console.error('PATCH pyq', e)
    return serverError()
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await db.pYQ.findUnique({ where: { id }, select: { id: true, uploaderId: true } })
    if (!existing) return notFound('Paper not found')

    // Private uploads: only the uploader (or an admin) may delete a paper.
    // A regular user's upload is only ever visible to them, so deleting it
    // affects nobody else; global / admin-published content is admin-managed.
    const isAdmin = await isAdminUser(session.user!.id)
    const isOwner = existing.uploaderId === session.user!.id
    if (!isAdmin && !isOwner) {
      return NextResponse.json({ error: 'Only the uploader or an admin can delete this.' }, { status: 403 })
    }

    await db.pYQ.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('DELETE pyq', e)
    return serverError()
  }
}
