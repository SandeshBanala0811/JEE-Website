import { mockTotal, mockMaximum, subjectMaximum } from '@/lib/mock-scoring'
import type { MockTest, PracticeEntry, RevisionChapter, Mistake, Goal } from '@/lib/types'

export interface SubjectStat {
  subject: 'physics' | 'chemistry' | 'math'
  label: string
  avg: number
  best: number
  bestMaximum: number
  averagePercent: number
  latest: number
  total: number // sum
}

export interface TestPoint {
  id: string
  name: string
  date: string
  label: string // d MMM
  examType: string
  total: number
  maxTotal: number
  percent: number
  accuracy: number
  physics: number
  chemistry: number
  math: number
  timeTaken: number
}

export interface OverallStats {
  count: number
  latest: MockTest | null
  latestTotal: number
  latestDelta: number | null // vs previous test
  best: MockTest | null
  bestTotal: number
  avgTotal: number
  avgPercent: number
  overallAccuracy: number
  totalQuestionsAttempted: number
  totalCorrect: number
  totalIncorrect: number
  totalTimeHours: number
  points: TestPoint[] // chronological
  subjects: SubjectStat[]
  consistency: number // 0-100 (100 = perfectly consistent)
  stdDev: number
  mainStats: { count: number; avg: number; best: number; avgAccuracy: number }
  advStats: { count: number; avg: number; best: number; avgAccuracy: number }
  strongest: SubjectStat | null
  weakest: SubjectStat | null
}

const round1 = (n: number) => Math.round(n * 10) / 10

export function computeOverallStats(tests: MockTest[]): OverallStats {
  const sorted = [...tests].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  const count = sorted.length

  const points: TestPoint[] = sorted.map((t) => {
    const total = mockTotal(t)
    const maxTotal = mockMaximum(t)
    const att = t.attempted || 1
    return {
      id: t.id,
      name: t.name,
      date: t.date,
      label: new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      examType: t.examType,
      total,
      maxTotal,
      percent: round1((total / maxTotal) * 100),
      accuracy: Math.round((t.correct / att) * 100),
      physics: t.physics,
      chemistry: t.chemistry,
      math: t.math,
      timeTaken: t.timeTaken,
    }
  })

  const totals = points.map((p) => p.total)
  const bestTotal = totals.length ? Math.max(...totals) : 0
  const best = count ? sorted[totals.indexOf(bestTotal)] : null
  const avgTotal = count ? totals.reduce((a, b) => a + b, 0) / count : 0
  const maxTotals = points.map((p) => p.maxTotal)
  const avgPercent = count ? points.reduce((a, p) => a + p.percent, 0) / count : 0

  const totalAttempts = sorted.reduce((a, t) => a + t.attempted, 0)
  const totalCorrect = sorted.reduce((a, t) => a + t.correct, 0)
  const totalIncorrect = sorted.reduce((a, t) => a + t.incorrect, 0)
  const overallAccuracy = totalAttempts ? Math.round((totalCorrect / totalAttempts) * 100) : 0

  const latest = count ? sorted[count - 1] : null
  const prev = count > 1 ? sorted[count - 2] : null
  const latestTotal = latest ? mockTotal(latest) : 0
  const latestDelta = prev && latest?.examType === prev.examType && mockMaximum(latest) === mockMaximum(prev) ? latestTotal - mockTotal(prev) : null

  const mkSubject = (key: 'physics' | 'chemistry' | 'math', label: string): SubjectStat => {
    const vals = sorted.map((t) => t[key])
    const ratios = sorted.map((t) => t[key] / subjectMaximum(t, key))
    const bestIndex = ratios.length ? ratios.indexOf(Math.max(...ratios)) : -1
    return {
      subject: key,
      label,
      avg: vals.length ? round1(vals.reduce((a, b) => a + b, 0) / vals.length) : 0,
      best: bestIndex >= 0 ? vals[bestIndex] : 0,
      bestMaximum: bestIndex >= 0 ? subjectMaximum(sorted[bestIndex], key) : 0,
      averagePercent: count ? round1((ratios.reduce((sum, ratio) => sum + ratio, 0) / count) * 100) : 0,
      latest: vals.length ? vals[vals.length - 1] : 0,
      total: vals.reduce((a, b) => a + b, 0),
    }
  }
  const subjects = [mkSubject('physics', 'Physics'), mkSubject('chemistry', 'Chemistry'), mkSubject('math', 'Mathematics')]
  const nonEmpty = subjects.filter((s) => count > 0)
  const strongest = nonEmpty.length ? [...nonEmpty].sort((a, b) => b.averagePercent - a.averagePercent)[0] : null
  const weakest = nonEmpty.length ? [...nonEmpty].sort((a, b) => a.averagePercent - b.averagePercent)[0] : null

  const stdDev = count > 1 ? Math.sqrt(totals.reduce((a, t) => a + (t - avgTotal) ** 2, 0) / count) : 0
  const consistency = count > 1 && avgTotal > 0 ? Math.max(0, Math.round((1 - stdDev / avgTotal) * 100)) : 0

  const main = sorted.filter((t) => t.examType === 'MAIN')
  const adv = sorted.filter((t) => t.examType === 'ADVANCED')
  const accOf = (list: MockTest[]) => {
    const att = list.reduce((a, t) => a + t.attempted, 0)
    const cor = list.reduce((a, t) => a + t.correct, 0)
    return att ? Math.round((cor / att) * 100) : 0
  }

  return {
    count,
    latest,
    latestTotal,
    latestDelta,
    best,
    bestTotal,
    avgTotal: round1(avgTotal),
    avgPercent: round1(avgPercent),
    overallAccuracy,
    totalQuestionsAttempted: totalAttempts,
    totalCorrect,
    totalIncorrect,
    totalTimeHours: round1(sorted.reduce((a, t) => a + t.timeTaken, 0) / 60),
    points,
    subjects,
    strongest,
    weakest,
    consistency,
    stdDev: round1(stdDev),
    mainStats: {
      count: main.length,
      avg: main.length ? round1(main.reduce((a, t) => a + t.physics + t.chemistry + t.math, 0) / main.length) : 0,
      best: main.length ? Math.max(...main.map((t) => t.physics + t.chemistry + t.math)) : 0,
      avgAccuracy: accOf(main),
    },
    advStats: {
      count: adv.length,
      avg: adv.length ? round1(adv.reduce((a, t) => a + t.physics + t.chemistry + t.math, 0) / adv.length) : 0,
      best: adv.length ? Math.max(...adv.map((t) => t.physics + t.chemistry + t.math)) : 0,
      avgAccuracy: accOf(adv),
    },
  }
}

/* ---------------- practice ---------------- */
export interface ChapterPractice {
  subject: string
  chapter: string
  attempted: number
  correct: number
  incorrect: number
  accuracy: number
  sessions: number
  bookmarked: number
}

export function computePracticeStats(entries: PracticeEntry[]) {
  const totalQuestions = entries.reduce((a, e) => a + e.attempted, 0)
  const totalCorrect = entries.reduce((a, e) => a + e.correct, 0)
  const totalIncorrect = entries.reduce((a, e) => a + e.incorrect, 0)
  const accuracy = totalQuestions ? Math.round((totalCorrect / totalQuestions) * 100) : 0

  const map = new Map<string, ChapterPractice>()
  for (const e of entries) {
    const key = `${e.subject}|${e.chapter}`
    const cur =
      map.get(key) ?? { subject: e.subject, chapter: e.chapter, attempted: 0, correct: 0, incorrect: 0, accuracy: 0, sessions: 0, bookmarked: 0 }
    cur.attempted += e.attempted
    cur.correct += e.correct
    cur.incorrect += e.incorrect
    cur.sessions += 1
    cur.bookmarked += e.bookmarked ? 1 : 0
    cur.accuracy = cur.attempted ? Math.round((cur.correct / cur.attempted) * 100) : 0
    map.set(key, cur)
  }
  const chapters = [...map.values()].sort((a, b) => b.attempted - a.attempted)

  const bySubject = (['PHYSICS', 'CHEMISTRY', 'MATHEMATICS'] as const).map((subject) => {
    const list = entries.filter((e) => e.subject === subject)
    const att = list.reduce((a, e) => a + e.attempted, 0)
    const cor = list.reduce((a, e) => a + e.correct, 0)
    return { subject, questions: att, correct: cor, accuracy: att ? Math.round((cor / att) * 100) : 0, sessions: list.length }
  })

  const bookmarks = entries.filter((e) => e.bookmarked).length

  return { totalQuestions, totalCorrect, totalIncorrect, accuracy, chapters, bySubject, bookmarks, sessions: entries.length }
}

/* ---------------- revision ---------------- */
export function computeRevisionStats(chapters: RevisionChapter[]) {
  const bySubject = (['PHYSICS', 'CHEMISTRY', 'MATHEMATICS'] as const).map((subject) => {
    const list = chapters.filter((c) => c.subject === subject)
    const completed = list.filter((c) => c.status === 'COMPLETED').length
    const inProgress = list.filter((c) => c.status === 'IN_PROGRESS').length
    const notStarted = list.filter((c) => c.status === 'NOT_STARTED').length
    const formulasRevised = list.filter((c) => c.formulaRevised).length
    return {
      subject,
      total: list.length,
      completed,
      inProgress,
      notStarted,
      formulasRevised,
      percent: list.length ? Math.round((completed / list.length) * 100) : 0,
    }
  })
  const total = chapters.length
  const completed = chapters.filter((c) => c.status === 'COMPLETED').length
  const dueChapters = chapters.filter((c) => {
    if (c.status === 'COMPLETED') return false
    if (c.targetDate && new Date(c.targetDate).getTime() < Date.now()) return true
    if (c.status === 'IN_PROGRESS' && c.lastRevisedAt && Date.now() - new Date(c.lastRevisedAt).getTime() > 12 * 86400000) return true
    return false
  })
  const totalRevisions = chapters.reduce((a, c) => a + c.revisionCount, 0)
  return {
    bySubject,
    total,
    completed,
    percent: total ? Math.round((completed / total) * 100) : 0,
    dueChapters,
    totalRevisions,
  }
}

/* ---------------- mistakes ---------------- */
export function computeMistakeStats(mistakes: Mistake[]) {
  const open = mistakes.filter((m) => m.status === 'OPEN').length
  const resolved = mistakes.filter((m) => m.status === 'RESOLVED').length
  const byType = (['CONCEPTUAL', 'CALCULATION', 'SILLY', 'TIME'] as const).map((type) => ({
    type,
    count: mistakes.filter((m) => m.type === type).length,
    open: mistakes.filter((m) => m.type === type && m.status === 'OPEN').length,
  }))
  const bySubject = (['PHYSICS', 'CHEMISTRY', 'MATHEMATICS'] as const).map((subject) => ({
    subject,
    count: mistakes.filter((m) => m.subject === subject).length,
  }))
  const byChapter = [...new Set(mistakes.map((m) => `${m.subject}|${m.chapter}`))]
    .map((key) => {
      const [subject, chapter] = key.split('|')
      return { subject, chapter, count: mistakes.filter((m) => m.subject === subject && m.chapter === chapter).length }
    })
    .sort((a, b) => b.count - a.count)
  return {
    total: mistakes.length,
    open,
    resolved,
    resolutionRate: mistakes.length ? Math.round((resolved / mistakes.length) * 100) : 0,
    byType,
    bySubject,
    byChapter,
  }
}

/* ---------------- goals ---------------- */
export function computeGoalStats(goals: Goal[]) {
  const active = goals.filter((g) => g.status === 'ACTIVE')
  const completed = goals.filter((g) => g.status === 'COMPLETED')
  const completion = goals.length ? Math.round((completed.length / goals.length) * 100) : 0
  const progressOf = (g: Goal) => (g.targetValue && g.targetValue > 0 ? Math.min(100, Math.round((g.currentValue / g.targetValue) * 100)) : g.status === 'COMPLETED' ? 100 : 0)
  return { active, completed, completion, progressOf }
}

/* ---------------- countdown ---------------- */
export function daysUntil(date?: string | null): number | null {
  if (!date) return null
  const target = new Date(date)
  const now = new Date()
  const diff = Math.ceil((target.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000)
  return diff
}

export function nextExam(profile: { examDateMain?: string | null; examDateAdvanced?: string | null; examTarget?: string } | undefined) {
  if (!profile) return null
  const main = daysUntil(profile.examDateMain)
  const adv = daysUntil(profile.examDateAdvanced)
  const candidates = [
    { label: 'JEE Main', days: main },
    { label: 'JEE Advanced', days: adv },
  ].filter((c) => c.days !== null && (c.days as number) >= 0) as { label: string; days: number }[]
  if (!candidates.length) return null
  return candidates.sort((a, b) => a.days - b.days)[0]
}
