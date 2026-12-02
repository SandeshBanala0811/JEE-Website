import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, notFound } from '@/lib/api-helpers'
import { isAdminUser } from '@/lib/visibility'

const SHEET_SUBJECTS = ['PHYSICS', 'CHEMISTRY', 'MATHEMATICS', 'GENERAL']

const SHEET_SELECT = {
  id: true,
  title: true,
  subject: true,
  chapter: true,
  description: true,
  kind: true,
  fileName: true,
  mimeType: true,
  sizeBytes: true,
  noteContent: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
} as const

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await db.sheet.findUnique({ where: { id } })
    if (!existing) return notFound('Sheet not found')

    // Private uploads: only the uploader (or an admin) may edit a sheet.
    // Global content (no uploader) is admin-managed.
    if (!(await isAdminUser(session.user!.id)) && existing.uploaderId !== session.user!.id) {
      return NextResponse.json({ error: 'Only the uploader or an admin can edit this.' }, { status: 403 })
    }

    const body = (await req.json()) as Record<string, unknown>

    const data: Record<string, unknown> = {
      title:
        typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 160) : existing.title,
      subject:
        typeof body.subject === 'string' && SHEET_SUBJECTS.includes(body.subject) ? body.subject : existing.subject,
      chapter:
        body.chapter !== undefined
          ? typeof body.chapter === 'string' && body.chapter.trim()
            ? body.chapter.trim()
            : null
          : existing.chapter,
      description:
        body.description !== undefined
          ? typeof body.description === 'string' && body.description.trim()
            ? body.description.trim().slice(0, 300)
            : null
          : existing.description,
    }

    if (existing.kind === 'NOTE' && body.noteContent !== undefined) {
      const noteContent = typeof body.noteContent === 'string' ? body.noteContent.trim() : ''
      if (!noteContent) return NextResponse.json({ error: 'Note content cannot be empty.' }, { status: 400 })
      if (noteContent.length > 60_000)
        return NextResponse.json({ error: 'Note is too long (60k character limit).' }, { status: 400 })
      data.noteContent = noteContent
      data.sizeBytes = Buffer.byteLength(noteContent, 'utf8')
    }

    const sheet = await db.sheet.update({ where: { id }, data, select: SHEET_SELECT })
    return NextResponse.json(sheet)
  } catch (e) {
    console.error('PATCH sheet', e)
    return serverError()
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const existing = await db.sheet.findUnique({ where: { id }, select: { id: true, uploaderId: true } })
    if (!existing) return notFound('Sheet not found')

    const isAdmin = await isAdminUser(session.user!.id)
    const isOwner = existing.uploaderId === session.user!.id

    // Admin deletes remove the sheet for EVERYONE (per-user states cascade away).
    // The owner deletes their own upload outright — it was only ever visible
    // to them, so nobody else is affected. Everyone else only hides it for
    // themselves — the shared library is untouched.
    if (isAdmin || isOwner) {
      await db.sheet.delete({ where: { id } })
      return NextResponse.json({ ok: true, scope: 'all' })
    }

    await db.sheetUserState.upsert({
      where: { userId_sheetId: { userId: session.user!.id, sheetId: id } },
      create: { userId: session.user!.id, sheetId: id, deleted: true },
      update: { deleted: true },
    })
    return NextResponse.json({ ok: true, scope: 'self' })
  } catch (e) {
    console.error('DELETE sheet', e)
    return serverError()
  }
}
