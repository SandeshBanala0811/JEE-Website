import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, unauthorized, serverError } from '@/lib/api-helpers'

// GET /api/export?format=json|csv&entity=all|mock-tests|practice|mistakes|goals|revision|formulas
export async function GET(req: Request) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  try {
    const { searchParams } = new URL(req.url)
    const format = searchParams.get('format') === 'csv' ? 'csv' : 'json'
    const entity = searchParams.get('entity') ?? 'all'

    const [mockTests, practice, mistakes, goals, revisionChapters, revisionLogs, collections, formulaStates] =
      await Promise.all([
        db.mockTest.findMany({ where: { userId: session.user.id }, orderBy: { date: 'desc' } }),
        db.practiceEntry.findMany({ where: { userId: session.user.id }, orderBy: { date: 'desc' } }),
        db.mistake.findMany({ where: { userId: session.user.id }, orderBy: { date: 'desc' } }),
        db.goal.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: 'desc' } }),
        db.revisionChapter.findMany({ where: { userId: session.user.id }, orderBy: { chapter: 'asc' } }),
        db.revisionLog.findMany({ where: { userId: session.user.id }, orderBy: { date: 'desc' } }),
        db.collection.findMany({ where: { userId: session.user.id }, include: { items: { select: { formulaId: true } } } }),
        db.formulaUserState.findMany({ where: { userId: session.user.id } }),
      ])

    if (format === 'json') {
      const user = await db.user.findUnique({
        where: { id: session.user.id },
        select: { id: true, name: true, username: true, examTarget: true, examDateMain: true, examDateAdvanced: true, createdAt: true },
      })
      const payload = {
        exportedAt: new Date().toISOString(),
        app: 'ApexJEE',
        user,
        mockTests,
        practice,
        mistakes,
        goals,
        revision: { chapters: revisionChapters, logs: revisionLogs },
        formulaLibrary: { collections, formulaStates },
      }
      const stamp = new Date().toISOString().slice(0, 10)
      return new NextResponse(JSON.stringify(payload, null, 2), {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="apexjee-backup-${stamp}.json"`,
        },
      })
    }

    // CSV of one entity
    const toCsv = (rows: Record<string, unknown>[]): string => {
      if (!rows.length) return 'no data'
      const cols = Object.keys(rows[0])
      const esc = (v: unknown) => {
        if (v === null || v === undefined) return ''
        const s = v instanceof Date ? v.toISOString() : String(v)
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
      }
      return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n')
    }

    let rows: Record<string, unknown>[] = []
    switch (entity) {
      case 'mock-tests':
        rows = mockTests.map((t) => ({ ...t, total: t.physics + t.chemistry + t.math, maxTotal: t.maxPerSubject * 3 }))
        break
      case 'practice':
        rows = practice
        break
      case 'mistakes':
        rows = mistakes
        break
      case 'goals':
        rows = goals
        break
      case 'revision':
        rows = revisionChapters
        break
      default:
        rows = mockTests.map((t) => ({ ...t, total: t.physics + t.chemistry + t.math, maxTotal: t.maxPerSubject * 3 }))
    }
    const stamp = new Date().toISOString().slice(0, 10)
    return new NextResponse(toCsv(rows), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="apexjee-${entity}-${stamp}.csv"`,
      },
    })
  } catch (e) {
    console.error('GET export', e)
    return serverError()
  }
}
