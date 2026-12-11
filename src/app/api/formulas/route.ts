import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError, timedReadJson } from '@/lib/api-helpers'

export async function GET(req: Request) {
  const startedAt = performance.now()
  const session = await requireAuth()
  if (!session) return unauthorized()
  const readStartedAt = performance.now()
  try {
    const { searchParams } = new URL(req.url)
    const subject = searchParams.get('subject')
    const chapter = searchParams.get('chapter')
    const q = searchParams.get('q')

    const where: Record<string, unknown> = {}
    if (subject) where.subject = subject
    if (chapter) where.chapter = chapter

    const [formulas, states] = await Promise.all([
      db.formula.findMany({ where, orderBy: [{ sortOrder: 'asc' }] }),
      db.formulaUserState.findMany({ where: { userId: session.user.id } }),
    ])
    const stateMap = new Map(states.map((s) => [s.formulaId, s]))

    let items = formulas.map((f) => {
      const st = stateMap.get(f.id)
      return {
        id: f.id,
        subject: f.subject,
        chapter: f.chapter,
        title: f.title,
        latex: f.latex,
        notes: f.notes,
        tags: f.tags,
        kind: f.kind,
        sortOrder: f.sortOrder,
        bookmarked: st?.bookmarked ?? false,
        revised: st?.revised ?? false,
        revisedAt: st?.revisedAt ?? null,
      }
    })

    if (q) {
      const needle = q.trim().toLowerCase()
      if (needle) {
        items = items.filter(
          (f) =>
            f.title.toLowerCase().includes(needle) ||
            f.chapter.toLowerCase().includes(needle) ||
            f.notes?.toLowerCase().includes(needle) ||
            f.tags.toLowerCase().includes(needle) ||
            f.latex.toLowerCase().includes(needle)
        )
      }
    }

    return timedReadJson({ formulas: items }, startedAt, readStartedAt)
  } catch (e) {
    console.error('GET formulas', e)
    return serverError()
  }
}
