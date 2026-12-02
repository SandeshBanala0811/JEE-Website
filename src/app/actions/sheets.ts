'use server'

import { db } from '@/lib/db'
import { ActionError, assertAuth, serialize, fail } from '@/lib/action-utils'
import type { Sheet } from '@/lib/types'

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
  uploaderId: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
} as const

function normalizeSubject(v: unknown, fallback = 'GENERAL'): string {
  return typeof v === 'string' && SHEET_SUBJECTS.includes(v) ? v : fallback
}

/**
 * Mirrors the JSON branch of POST /api/sheets (short notes).
 * PDF uploads stay on the API route (multipart) and are untouched.
 * The uploader is recorded; visibility (private vs published) is decided at
 * read time by the uploader's role — admin uploads are published to everyone.
 */
export async function createNote(body: Record<string, unknown>): Promise<Sheet> {
  const session = await assertAuth()
  try {
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : ''
    if (!title) throw new ActionError('Give the note a title.')
    const noteContent = typeof body.noteContent === 'string' ? body.noteContent.trim() : ''
    if (!noteContent) throw new ActionError('Write some content for the note.')
    if (noteContent.length > 60_000) throw new ActionError('Note is too long (60k character limit).')

    const sheet = await db.sheet.create({
      data: {
        title,
        subject: normalizeSubject(body.subject),
        chapter:
          typeof body.chapter === 'string' && body.chapter.trim() ? body.chapter.trim() : null,
        description:
          typeof body.description === 'string' && body.description.trim()
            ? body.description.trim().slice(0, 300)
            : null,
        kind: 'NOTE',
        sizeBytes: Buffer.byteLength(noteContent, 'utf8'),
        noteContent,
        uploaderId: session.user!.id,
      },
      select: SHEET_SELECT,
    })
    return serialize(sheet)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors PATCH /api/sheets/[id] */
export async function updateSheet(input: { id: string } & Record<string, unknown>): Promise<Sheet> {
  const session = await assertAuth()
  const { id, ...body } = input
  try {
    const existing = await db.sheet.findUnique({ where: { id } })
    if (!existing) throw new ActionError('Sheet not found')

    // Private uploads: only the uploader (or an admin) may edit a sheet.
    // Global content (no uploader) is admin-managed.
    const me = await db.user.findUnique({ where: { id: session.user!.id }, select: { role: true } })
    if (me?.role !== 'ADMIN' && existing.uploaderId !== session.user!.id) {
      throw new ActionError('Only the uploader or an admin can edit this.')
    }

    const data: Record<string, unknown> = {
      title:
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim().slice(0, 160)
          : existing.title,
      subject:
        typeof body.subject === 'string' && SHEET_SUBJECTS.includes(body.subject)
          ? body.subject
          : existing.subject,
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
      if (!noteContent) throw new ActionError('Note content cannot be empty.')
      if (noteContent.length > 60_000) throw new ActionError('Note is too long (60k character limit).')
      data.noteContent = noteContent
      data.sizeBytes = Buffer.byteLength(noteContent, 'utf8')
    }

    const sheet = await db.sheet.update({ where: { id }, data, select: SHEET_SELECT })
    return serialize(sheet)
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}

/** Mirrors DELETE /api/sheets/[id]
 *  Admin → hard delete (gone for everyone). The owner → their upload was only
 *  ever visible to them, so delete it outright. Anyone else → hide for self only. */
export async function deleteSheet(id: string): Promise<{ ok: true; scope: 'all' | 'self' }> {
  const session = await assertAuth()
  try {
    const existing = await db.sheet.findUnique({ where: { id }, select: { id: true, uploaderId: true } })
    if (!existing) throw new ActionError('Sheet not found')

    const me = await db.user.findUnique({ where: { id: session.user!.id }, select: { role: true } })
    const isOwner = existing.uploaderId === session.user!.id

    if (me?.role === 'ADMIN' || isOwner) {
      await db.sheet.delete({ where: { id } })
      return { ok: true, scope: 'all' }
    }

    await db.sheetUserState.upsert({
      where: { userId_sheetId: { userId: session.user!.id, sheetId: id } },
      create: { userId: session.user!.id, sheetId: id, deleted: true },
      update: { deleted: true },
    })
    return { ok: true, scope: 'self' }
  } catch (e) {
    if (e instanceof ActionError) throw e
    return fail(e)
  }
}
