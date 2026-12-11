import { db } from '@/lib/db'
import { sheetAccessWhere } from '@/lib/sheet-access'
import { requireAuth } from '@/lib/api-helpers'
import { CHAPTERS, REVISION_EXCLUDED, SUBJECTS } from '@/lib/chapters'
import type {
  Profile,
  MockTest,
  Formula,
  FormulaCollection,
  RevisionChapter,
  RevisionLog,
  PracticeEntry,
  Mistake,
  Goal,
  Sheet,
} from '@/lib/types'

/**
 * Phase 3 server read layer.
 *
 * Pages call these helpers at request time (via HydrationBoundary prefetch)
 * so every view renders with real data straight from Postgres instead of
 * waiting on a client-side fetch waterfall.
 *
 * Contract: each function returns EXACTLY the same JSON shape as its /api
 * counterpart (dates serialised to ISO strings) so the hydrated cache is
 * indistinguishable from what the client fetchers produce.
 */

async function authedUserId(): Promise<string> {
  const session = await requireAuth()
  if (!session?.user?.id) throw new Error('Unauthorized')
  return session.user.id
}

/** Same serialisation NextResponse.json() performs (Date -> ISO string). */
function json<T>(value: unknown): T {
  return JSON.parse(JSON.stringify(value)) as T
}

const PROFILE_SELECT = {
  id: true,
  name: true,
  username: true,
  role: true,
  examTarget: true,
  examDateMain: true,
  examDateAdvanced: true,
  createdAt: true,
} as const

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

export async function getProfile(): Promise<Profile> {
  const userId = await authedUserId()
  const user = await db.user.findUnique({
    where: { id: userId },
    select: PROFILE_SELECT,
  })
  if (!user) throw new Error('Unauthorized')
  return json(user)
}

export async function getMockTests(): Promise<MockTest[]> {
  const userId = await authedUserId()
  const tests = await db.mockTest.findMany({
    where: { userId },
    orderBy: { date: 'desc' },
  })
  return json(tests)
}

export async function getFormulas(): Promise<{ formulas: Formula[] }> {
  const userId = await authedUserId()
  const [formulas, states] = await Promise.all([
    db.formula.findMany({ orderBy: { sortOrder: 'asc' } }),
    db.formulaUserState.findMany({ where: { userId } }),
  ])
  const stateMap = new Map(states.map((s) => [s.formulaId, s]))
  const items = formulas.map((f) => {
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
  return json({ formulas: items })
}

export async function getCollections(): Promise<FormulaCollection[]> {
  const userId = await authedUserId()
  const collections = await db.collection.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    include: { items: { select: { formulaId: true } } },
  })
  return json(collections)
}

export async function getRevision(): Promise<{ chapters: RevisionChapter[]; logs: RevisionLog[] }> {
  return readRevision(await authedUserId())
}

export async function readRevision(userId: string): Promise<{ chapters: RevisionChapter[]; logs: RevisionLog[] }> {
  const loadChapters = () => db.revisionChapter.findMany({
    where: { userId },
    orderBy: [{ subject: 'asc' }, { chapter: 'asc' }],
  })
  const [savedChapters, logs] = await Promise.all([
    loadChapters(),
    db.revisionLog.findMany({ where: { userId }, orderBy: { date: 'desc' }, take: 120 }),
  ])
  let chapters = savedChapters
  if (chapters.length === 0) {
    const rows = SUBJECTS.flatMap((subject) =>
      CHAPTERS[subject]
        .filter((chapter) => !REVISION_EXCLUDED.has(chapter))
        .map((chapter) => ({ userId, subject, chapter }))
    )
    await db.revisionChapter.createMany({ data: rows, skipDuplicates: true })
    chapters = await loadChapters()
  }
  return json({ chapters, logs })
}

export async function getPractice(): Promise<PracticeEntry[]> {
  const userId = await authedUserId()
  const entries = await db.practiceEntry.findMany({
    where: { userId },
    orderBy: { date: 'desc' },
  })
  return json(entries)
}

export async function getMistakes(): Promise<Mistake[]> {
  const userId = await authedUserId()
  const mistakes = await db.mistake.findMany({
    where: { userId },
    orderBy: { date: 'desc' },
  })
  return json(mistakes)
}

export async function getGoals(): Promise<Goal[]> {
  const userId = await authedUserId()
  const goals = await db.goal.findMany({
    where: { userId },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
  })
  return json(goals)
}

export async function getSheets(): Promise<{ sheets: Sheet[] }> {
  return readSheets(await authedUserId())
}

export async function readSheets(
  userId: string,
  filters: { subject?: string; kind?: string } = {},
): Promise<{ sheets: Sheet[] }> {
  const sheets = await db.sheet.findMany({
    where: {
      ...sheetAccessWhere(userId),
      ...filters,
      userStates: { none: { userId, deleted: true } },
    },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    select: SHEET_SELECT,
  })
  return json({ sheets })
}
