import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, badRequest } from '@/lib/api-helpers'
import { isAdminUser, adminUserIds, visibleToViewer } from '@/lib/visibility'

const SHEET_SUBJECTS = ['PHYSICS', 'CHEMISTRY', 'MATHEMATICS', 'GENERAL']
const MAX_PDF_BYTES = 50 * 1024 * 1024 // 50 MB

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

function str(v: FormDataEntryValue | null): string {
  return typeof v === 'string' ? v.trim() : ''
}

function normalizeSubject(v: unknown, fallback = 'GENERAL'): string {
  return typeof v === 'string' && SHEET_SUBJECTS.includes(v) ? v : fallback
}

export async function GET(req: Request) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    const { searchParams } = new URL(req.url)
    const subject = searchParams.get('subject')
    const kind = searchParams.get('kind')

    const where: Record<string, unknown> = {}
    if (subject) where.subject = subject
    if (kind) where.kind = kind

    // Visibility: admins see the whole library. Everyone else sees global
    // content (no uploader), their own uploads, and files uploaded by an
    // admin (admins publish for everyone).
    if (!(await isAdminUser(session.user!.id))) {
      Object.assign(where, visibleToViewer(session.user!.id, await adminUserIds()))
    }

    // Hide sheets this user personally deleted (non-admin delete = hide-for-self).
    const hidden = await db.sheetUserState.findMany({
      where: { userId: session.user!.id, deleted: true },
      select: { sheetId: true },
    })
    const hiddenIds = new Set(hidden.map((h) => h.sheetId))

    const sheets = await db.sheet.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: SHEET_SELECT,
    })
    return NextResponse.json({ sheets: sheets.filter((s) => !hiddenIds.has(s.id)) })
  } catch (e) {
    console.error('GET sheets', e)
    return serverError()
  }
}

export async function POST(req: Request) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    const contentType = req.headers.get('content-type') ?? ''

    /* ---- PDF upload (multipart) — kind chooses the section: 'PDF' (Sheets) or 'NOTE' (Short Notes) ---- */
    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData()
      const file = form.get('file')
      if (!(file instanceof File) || file.size === 0) return badRequest('Choose a PDF file to upload.')
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
      if (!isPdf) return badRequest('Only PDF files are supported.')
      if (file.size > MAX_PDF_BYTES) return badRequest('PDF is larger than the 50 MB limit.')

      const kindRaw = str(form.get('kind')).toUpperCase()
      const kind = kindRaw === 'NOTE' ? 'NOTE' : 'PDF'

      const title = (str(form.get('title')) || file.name.replace(/\.pdf$/i, '').trim() || 'Untitled sheet').slice(0, 160)
      const subject = normalizeSubject(form.get('subject'), 'GENERAL')
      const chapterRaw = str(form.get('chapter'))
      const description = str(form.get('description')) || null

      const bytes = new Uint8Array(await file.arrayBuffer())
      const sheet = await db.sheet.create({
        data: {
          title,
          subject,
          chapter: chapterRaw || null,
          description,
          kind,
          fileName: file.name.slice(0, 200),
          mimeType: 'application/pdf',
          sizeBytes: file.size,
          data: bytes,
          // Private uploads: the uploader is recorded; visibility (private vs
          // published-for-everyone) is decided at read time by the uploader's role.
          uploaderId: session.user!.id,
        },
        select: SHEET_SELECT,
      })
      return NextResponse.json(sheet, { status: 201 })
    }

    /* ---- Short note (JSON) ---- */
    const body = (await req.json()) as Record<string, unknown>
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : ''
    if (!title) return badRequest('Give the note a title.')
    const noteContent = typeof body.noteContent === 'string' ? body.noteContent.trim() : ''
    if (!noteContent) return badRequest('Write some content for the note.')
    if (noteContent.length > 60_000) return badRequest('Note is too long (60k character limit).')

    const sheet = await db.sheet.create({
      data: {
        title,
        subject: normalizeSubject(body.subject, 'GENERAL'),
        chapter: typeof body.chapter === 'string' && body.chapter.trim() ? body.chapter.trim() : null,
        description: typeof body.description === 'string' && body.description.trim() ? body.description.trim().slice(0, 300) : null,
        kind: 'NOTE',
        sizeBytes: Buffer.byteLength(noteContent, 'utf8'),
        noteContent,
        uploaderId: session.user!.id,
      },
      select: SHEET_SELECT,
    })
    return NextResponse.json(sheet, { status: 201 })
  } catch (e) {
    console.error('POST sheets', e)
    return serverError()
  }
}
