import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, badRequest } from '@/lib/api-helpers'
import { PYQ_SELECT, normalizeSubject, normalizeExam, normalizeYear, MAX_PDF_BYTES } from '@/lib/pyq-helpers'
import { isAdminUser, adminUserIds, visibleToViewer } from '@/lib/visibility'

function str(v: FormDataEntryValue | null): string {
  return typeof v === 'string' ? v.trim() : ''
}

export async function GET(req: Request) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    const { searchParams } = new URL(req.url)
    const subject = searchParams.get('subject')
    const year = searchParams.get('year')
    const exam = searchParams.get('exam')

    const where: Record<string, unknown> = {}
    if (subject) where.subject = subject
    if (exam) where.exam = exam
    const yearNum = year ? Number.parseInt(year, 10) : Number.NaN
    if (Number.isFinite(yearNum)) where.year = yearNum

    // Visibility: admins see the whole archive. Everyone else sees global
    // content (no uploader), their own uploads, and papers uploaded by an
    // admin (admins publish for everyone).
    if (!(await isAdminUser(session.user!.id))) {
      Object.assign(where, visibleToViewer(session.user!.id, await adminUserIds()))
    }

    const pyqs = await db.pYQ.findMany({
      where,
      orderBy: [{ year: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: PYQ_SELECT,
    })
    return NextResponse.json({ pyqs })
  } catch (e) {
    console.error('GET pyqs', e)
    return serverError()
  }
}

export async function POST(req: Request) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    const form = await req.formData()
    const file = form.get('file')
    if (!(file instanceof File) || file.size === 0) return badRequest('Choose a PDF file to upload.')
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    if (!isPdf) return badRequest('Only PDF files are supported.')
    if (file.size > MAX_PDF_BYTES) return badRequest('PDF is larger than the 50 MB limit.')

    const title = (str(form.get('title')) || file.name.replace(/\.pdf$/i, '').trim() || 'Untitled paper').slice(0, 160)
    const year = normalizeYear(form.get('year'))
    const description = str(form.get('description')) || null

    const bytes = new Uint8Array(await file.arrayBuffer())
    const pyq = await db.pYQ.create({
      data: {
        title,
        subject: normalizeSubject(form.get('subject')),
        year,
        exam: normalizeExam(form.get('exam')),
        description,
        fileName: file.name.slice(0, 200),
        mimeType: 'application/pdf',
        sizeBytes: file.size,
        data: bytes,
        // Private uploads: the uploader is recorded; visibility (private vs
        // published-for-everyone) is decided at read time by the uploader's role.
        uploaderId: session.user!.id,
      },
      select: PYQ_SELECT,
    })
    return NextResponse.json(pyq, { status: 201 })
  } catch (e) {
    console.error('POST pyqs', e)
    return serverError('Could not upload the paper. Please try again.')
  }
}
