import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError } from '@/lib/api-helpers'
import { CHAPTERS, REVISION_EXCLUDED, SUBJECTS } from '@/lib/chapters'

// Returns all revision chapters for the user; lazily seeds the full chapter
// list on first access so every account gets a complete tracker.
export async function GET() {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    let count = await db.revisionChapter.count({ where: { userId: session.user.id } })
    if (count === 0) {
      const rows = SUBJECTS.flatMap((subject) =>
        CHAPTERS[subject]
          .filter((c) => !REVISION_EXCLUDED.has(c))
          .map((chapter) => ({ userId: session.user.id, subject, chapter }))
      )
      for (let i = 0; i < rows.length; i += 60) {
        await db.revisionChapter.createMany({ data: rows.slice(i, i + 60) })
      }
      count = rows.length
    }

    const [chapters, logs] = await Promise.all([
      db.revisionChapter.findMany({
        where: { userId: session.user.id },
        orderBy: [{ subject: 'asc' }, { chapter: 'asc' }],
      }),
      db.revisionLog.findMany({
        where: { userId: session.user.id },
        orderBy: { date: 'desc' },
        take: 120,
      }),
    ])
    return NextResponse.json({ chapters, logs })
  } catch (e) {
    console.error('GET revision', e)
    return serverError()
  }
}
