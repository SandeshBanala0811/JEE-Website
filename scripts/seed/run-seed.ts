/**
 * Seeds the global formula library (Gyaan Sutra booklets + standard JEE library)
 * and a fully-populated demo account (username: demo / password: demo1234).
 * Idempotent and additive: re-running inserts only formulas not yet present
 * (unique key subject+chapter+title, skipDuplicates).
 */
import { PrismaClient } from '@prisma/client'
import type { Prisma } from '@prisma/client'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { hashPassword } from '../../src/lib/password'
import { physicsA } from './physics-a'
import { physicsB } from './physics-b'
import { physicsBooklet } from './physics-booklet'
import { chemistryA } from './chemistry-a'
import { chemistryB } from './chemistry-b'
import { chemistryBooklet } from './chemistry-booklet'
import { mathA } from './math-a'
import { mathB } from './math-b'
import { mathBooklet } from './math-booklet'
import { CHAPTERS } from '../../src/lib/chapters'
import { SHEET_FILES } from '../../src/lib/chapter-pdfs'
import type { FormulaSeed } from './types'

const db = new PrismaClient()

const DEMO_USERNAME = 'demo'

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000)
const dateOn = (iso: string) => new Date(`${iso}T10:00:00.000Z`)

interface MockSeed {
  name: string
  date: string
  examType: 'MAIN' | 'ADVANCED'
  p: number
  c: number
  m: number
  att: number
  corr: number
  inc: number
  unatt: number
  time: number
  remarks?: string
}

const MOCKS: MockSeed[] = [
  { name: 'ALLEN Full Test 1', date: '2026-07-12', examType: 'MAIN', p: 38, c: 52, m: 34, att: 54, corr: 40, inc: 14, unatt: 21, time: 178, remarks: 'Rushed through Chemistry, lost easy marks in Organic. Speed of calculation needs work.' },
  { name: 'ALLEN Full Test 2', date: '2026-07-26', examType: 'MAIN', p: 44, c: 49, m: 41, att: 56, corr: 43, inc: 13, unatt: 19, time: 175 },
  { name: 'PW Full Test 3', date: '2026-08-09', examType: 'MAIN', p: 48, c: 45, m: 44, att: 58, corr: 46, inc: 12, unatt: 17, time: 181, remarks: 'Physics improved after revising Rotational Mechanics. Chemistry dipped — redo Ionic Equilibrium.' },
  { name: 'FIITJEE AITS PT-1', date: '2026-08-23', examType: 'ADVANCED', p: 36, c: 42, m: 38, att: 42, corr: 29, inc: 13, unatt: 33, time: 179, remarks: 'First Advanced-pattern paper. Multi-correct questions are the weak spot.' },
  { name: 'ALLEN Full Test 5', date: '2026-09-06', examType: 'MAIN', p: 56, c: 51, m: 49, att: 60, corr: 49, inc: 11, unatt: 15, time: 172 },
  { name: 'Resonance Test 6', date: '2026-09-13', examType: 'MAIN', p: 61, c: 48, m: 52, att: 62, corr: 52, inc: 10, unatt: 13, time: 169, remarks: 'Best Physics score so far. Silly mistakes in Chemistry numericals — units slipped.' },
  { name: 'FIITJEE AITS PT-2', date: '2026-09-27', examType: 'ADVANCED', p: 41, c: 47, m: 45, att: 47, corr: 34, inc: 13, unatt: 28, time: 180 },
  { name: 'ALLEN Full Test 8', date: '2026-10-04', examType: 'MAIN', p: 64, c: 55, m: 58, att: 63, corr: 55, inc: 8, unatt: 12, time: 166, remarks: 'Attempt strategy of P->M->C worked. Less than 10 silly mistakes for the first time.' },
  { name: 'NTA Mock 9', date: '2026-10-18', examType: 'MAIN', p: 66, c: 58, m: 54, att: 64, corr: 56, inc: 8, unatt: 11, time: 171 },
  { name: 'FIITJEE AITS PT-3', date: '2026-10-25', examType: 'ADVANCED', p: 48, c: 52, m: 50, att: 50, corr: 37, inc: 13, unatt: 25, time: 178, remarks: 'Consistent improvement in Advanced papers. Coordinate geometry still costing marks.' },
  { name: 'ALLEN Full Test 11', date: '2026-11-01', examType: 'MAIN', p: 72, c: 61, m: 63, att: 65, corr: 58, inc: 7, unatt: 10, time: 164 },
  { name: 'NTA Mock 12', date: '2026-11-08', examType: 'MAIN', p: 70, c: 64, m: 66, att: 66, corr: 59, inc: 7, unatt: 9, time: 168 },
  { name: 'FIITJEE AITS PT-4', date: '2026-11-15', examType: 'ADVANCED', p: 55, c: 58, m: 52, att: 52, corr: 40, inc: 12, unatt: 23, time: 177, remarks: 'Crossed 160 in Advanced. Matrices + 3D Geometry pair solved cleanly.' },
  { name: 'ALLEN Full Test 14', date: '2026-11-22', examType: 'MAIN', p: 76, c: 68, m: 71, att: 67, corr: 62, inc: 5, unatt: 8, time: 162, remarks: 'Personal best — 215/300. Maintain this tempo into December mocks.' },
]

const PRACTICE: Array<{
  d: number; s: string; ch: string; topic: string; diff: 'EASY' | 'MEDIUM' | 'HARD'
  cat: 'MAIN' | 'ADVANCED'; att: number; corr: number; bm?: boolean; ref?: string; notes?: string
}> = [
  { d: 42, s: 'PHYSICS', ch: 'Rotational Mechanics', topic: 'Rolling motion on inclined planes', diff: 'HARD', cat: 'ADVANCED', att: 20, corr: 11, bm: true, ref: 'DC Pandey Ex 8.24', notes: 'Slipping vs rolling condition keeps tripping me — rederive v = 2gs/3.' },
  { d: 40, s: 'CHEMISTRY', ch: 'Ionic Equilibrium', topic: 'Buffer solutions and pH', diff: 'MEDIUM', cat: 'MAIN', att: 25, corr: 21, notes: 'Henderson-Hasselbalch is fine now.' },
  { d: 38, s: 'MATHEMATICS', ch: 'Definite Integration', topic: 'Properties and Kings rule', diff: 'MEDIUM', cat: 'MAIN', att: 30, corr: 24, notes: 'Symmetry questions take too long. Practise 10 more.' },
  { d: 35, s: 'PHYSICS', ch: 'Electrostatics', topic: 'Gauss law applications', diff: 'MEDIUM', cat: 'MAIN', att: 18, corr: 15 },
  { d: 33, s: 'MATHEMATICS', ch: '3D Geometry', topic: 'Shortest distance between skew lines', diff: 'HARD', cat: 'ADVANCED', att: 15, corr: 8, bm: true, ref: 'Cengage 3D Ex 3', notes: 'Vector form is easier than cartesian for me. Bookmark the standard result.' },
  { d: 31, s: 'CHEMISTRY', ch: 'Chemical Kinetics & Radioactivity', topic: 'First order half-life problems', diff: 'EASY', cat: 'MAIN', att: 22, corr: 20 },
  { d: 28, s: 'PHYSICS', ch: 'Modern Physics', topic: 'Bohr model and spectra', diff: 'EASY', cat: 'MAIN', att: 20, corr: 19 },
  { d: 26, s: 'CHEMISTRY', ch: 'Coordination Compounds', topic: 'CFSE and magnetic moment', diff: 'MEDIUM', cat: 'ADVANCED', att: 16, corr: 11, notes: 'Weak field vs strong field splitting — need the spectrochemical series memorised.' },
  { d: 24, s: 'MATHEMATICS', ch: 'Probability', topic: 'Bayes theorem', diff: 'MEDIUM', cat: 'MAIN', att: 18, corr: 13, bm: true, notes: 'Word problems still confuse — draw the tree first.' },
  { d: 21, s: 'PHYSICS', ch: 'Current Electricity', topic: 'Meter bridge and potentiometer', diff: 'MEDIUM', cat: 'MAIN', att: 15, corr: 12 },
  { d: 19, s: 'CHEMISTRY', ch: 'GOC - Electronic Effects', topic: 'Carbocation stability ordering', diff: 'MEDIUM', cat: 'MAIN', att: 24, corr: 22 },
  { d: 17, s: 'MATHEMATICS', ch: 'Conic Sections Basics', topic: 'Identifying conics from equation', diff: 'EASY', cat: 'MAIN', att: 12, corr: 11 },
  { d: 15, s: 'PHYSICS', ch: 'Ray Optics & Optical Instruments', topic: 'Lens maker and combinations', diff: 'MEDIUM', cat: 'MAIN', att: 20, corr: 16, notes: 'Sign convention slips in two questions.' },
  { d: 13, s: 'CHEMISTRY', ch: 'Aldehydes & Ketones', topic: 'Named reactions (Aldol, Cannizzaro)', diff: 'MEDIUM', cat: 'MAIN', att: 20, corr: 17 },
  { d: 11, s: 'MATHEMATICS', ch: 'Matrices & Determinants', topic: 'System of equations consistency', diff: 'MEDIUM', cat: 'MAIN', att: 16, corr: 14 },
  { d: 9, s: 'PHYSICS', ch: 'Simple Harmonic Motion', topic: 'Pendulums and combined springs', diff: 'HARD', cat: 'ADVANCED', att: 14, corr: 10, bm: true },
  { d: 7, s: 'CHEMISTRY', ch: 'Electrochemistry', topic: 'Nernst equation applications', diff: 'MEDIUM', cat: 'MAIN', att: 18, corr: 15, notes: 'Concentration cell sign handling is better now.' },
  { d: 5, s: 'MATHEMATICS', ch: 'Trigonometric Ratios & Identities', topic: 'Multiple angle transformations', diff: 'HARD', cat: 'ADVANCED', att: 20, corr: 13, notes: 'sin3x expansion applications — drill 10 problems tomorrow.' },
  { d: 3, s: 'PHYSICS', ch: 'Rotational Mechanics', topic: 'Moment of inertia of composite bodies', diff: 'MEDIUM', cat: 'MAIN', att: 15, corr: 13 },
  { d: 1, s: 'CHEMISTRY', ch: 'Solutions & Colligative Properties', topic: "van't Hoff factor problems", diff: 'MEDIUM', cat: 'MAIN', att: 15, corr: 14 },
]

const MISTAKES: Array<{
  d: number; s: string; ch: string; ref?: string; type: 'CONCEPTUAL' | 'CALCULATION' | 'SILLY' | 'TIME'
  desc: string; sol: string; src: 'MOCK' | 'PRACTICE'; resolved?: boolean
}> = [
  { d: 40, s: 'PHYSICS', ch: 'Rotational Mechanics', ref: 'ALLEN Full Test 2 · Q14', type: 'CONCEPTUAL', desc: 'Used translational KE only while finding total energy of a rolling cylinder — forgot rotational part.', sol: 'For rolling without slipping, total KE = 1/2 mv^2 (1 + I/mR^2). For solid cylinder that is 3/4 mv^2. Always add both terms.', src: 'MOCK', resolved: true },
  { d: 38, s: 'CHEMISTRY', ch: 'Ionic Equilibrium', ref: 'PW Full Test 3 · Q31', type: 'CALCULATION', desc: 'Buffer pH computed with log base 10 of the ratio inverted — got pH 3.2 instead of 8.8.', sol: 'In Henderson-Hasselbalch, pH = pKa + log([salt]/[acid]). Double-check which concentration sits in the numerator.', src: 'MOCK', resolved: true },
  { d: 34, s: 'MATHEMATICS', ch: '3D Geometry', ref: 'Cengage 3D Ex 3 · Q7', type: 'CONCEPTUAL', desc: 'Treated skew line shortest distance formula symmetric in the wrong order — mixed numerator and denominator vectors.', sol: 'SD = |(a2-a1) . (b1 x b2)| / |b1 x b2|. The cross product of direction vectors always goes in the denominator.', src: 'PRACTICE', resolved: true },
  { d: 30, s: 'PHYSICS', ch: 'Modern Physics', ref: 'ALLEN Full Test 5 · Q9', type: 'SILLY', desc: 'Read "number of photons per second" as energy per photon — dropped a factor of hc/lambda.', sol: 'Underline what is asked. Photons per second = P / (hc/lambda).', src: 'MOCK', resolved: true },
  { d: 27, s: 'CHEMISTRY', ch: 'Coordination Compounds', ref: 'FIITJEE AITS PT-2 · Q22', type: 'CONCEPTUAL', desc: 'Assumed d4 strong field gives t2g4 — actually low spin d4 is t2g4 with CFSE = -1.6 Delta + P.', sol: 'Pairing energy matters: compare CFSE + P for high vs low spin before deciding.', src: 'MOCK' },
  { d: 24, s: 'MATHEMATICS', ch: 'Probability', ref: 'Practice session', type: 'CONCEPTUAL', desc: 'Applied Bayes theorem with wrong prior — used P(defective) instead of P(machine) as the denominator base.', sol: 'Write the tree first: machine -> defective. Prior is the machine probability; likelihood is conditional defect rate.', src: 'PRACTICE' },
  { d: 20, s: 'PHYSICS', ch: 'Ray Optics & Optical Instruments', ref: 'NTA Mock 9 · Q18', type: 'SILLY', desc: 'Sign convention: took image distance as positive for a virtual image formed by a concave lens.', sol: 'Virtual image on the same side as object means v is negative in the lens formula. Draw the ray diagram before plugging in.', src: 'MOCK', resolved: true },
  { d: 16, s: 'CHEMISTRY', ch: 'Aldehydes & Ketones', ref: 'Practice session', type: 'TIME', desc: 'Spent 6 minutes recalling exact conditions of Clemmensen vs Wolff-Kishner and rushed the next two questions.', sol: 'Make a one-page comparison card: Clemmensen = Zn(Hg)/HCl (acidic), WK = NH2NH2/KOH (basic). Decide in 30 seconds.', src: 'PRACTICE' },
  { d: 12, s: 'MATHEMATICS', ch: 'Definite Integration', ref: 'ALLEN Full Test 11 · Q28', type: 'CALCULATION', desc: 'Applied Kings rule but forgot to flip the integral inside correctly — lost the symmetry term.', sol: 'With x -> a+b-x, replace the whole integrand, then add the two forms: 2I = integral of [f(x) + f(a+b-x)].', src: 'MOCK', resolved: true },
  { d: 8, s: 'PHYSICS', ch: 'Rotational Mechanics', ref: 'FIITJEE AITS PT-4 · Q11', type: 'TIME', desc: 'Moment of inertia of a composite body took 5 minutes with parallel-axis theorem applied three times.', sol: 'Standard composite shapes: memorise MOI about centres, then shift. Set a 90-second cap per MOI question.', src: 'MOCK' },
]

const decodeEscapes = (s: string) => s.replace(/\\u\{([0-9A-Fa-f]{4})\}|\\u([0-9A-Fa-f]{4})/g, (_m, a, b) => String.fromCharCode(parseInt(a ?? b, 16)))

async function seedFormulas() {
  const before = await db.formula.count()
  const sets: [string, FormulaSeed[]][] = [
    ['PHYSICS', [...physicsA, ...physicsB, ...physicsBooklet]],
    ['CHEMISTRY', [...chemistryA, ...chemistryB, ...chemistryBooklet]],
    ['MATHEMATICS', [...mathA, ...mathB, ...mathBooklet]],
  ]
  let i = 0
  for (const [subject, list] of sets) {
    const rows = list.map((f) => ({
      subject,
      chapter: f.chapter,
      title: f.title,
      latex: decodeEscapes(f.latex),
      notes: f.notes ? decodeEscapes(f.notes) : null,
      tags: (f.tags ?? []).join(','),
      kind: f.kind ?? 'formula',
      sortOrder: i++,
    }))
    const res = await db.formula.createMany({ data: rows, skipDuplicates: true })
    console.log(`${subject}: inserted ${res.count} / ${rows.length} (rest already present)`)
  }
  const after = await db.formula.count()
  console.log(`Formula library: ${before} -> ${after} (+${after - before})`)
}

async function seedDemoUser() {
  const existing = await db.user.findUnique({
    where: { username: DEMO_USERNAME },
    include: { _count: { select: { mockTests: true, goals: true } } },
  })
  if (existing && (existing._count.mockTests > 0 || existing._count.goals > 0)) {
    console.log('Demo user already seeded. Skipping.')
    return
  }
  if (existing) {
    // Partial seed from an interrupted run — wipe and rebuild (cascades to all children).
    await db.user.delete({ where: { id: existing.id } })
    console.log('Removed partial demo user; rebuilding.')
  }

  const user = await db.user.upsert({
    where: { username: DEMO_USERNAME },
    update: {},
    create: {
      username: DEMO_USERNAME,
      name: 'Arjun Mehta',
      passwordHash: hashPassword('demo1234'),
      examTarget: 'BOTH',
      examDateMain: new Date('2027-01-21T09:00:00.000Z'),
      examDateAdvanced: new Date('2027-05-23T09:00:00.000Z'),
    },
  })

  // Mock tests
  await db.mockTest.createMany({
    data: MOCKS.map((t) => ({
      userId: user.id,
      name: t.name,
      date: dateOn(t.date),
      examType: t.examType,
      physics: t.p,
      chemistry: t.c,
      math: t.m,
      maxPerSubject: 100,
      attempted: t.att,
      correct: t.corr,
      incorrect: t.inc,
      unattempted: t.unatt,
      timeTaken: t.time,
      remarks: t.remarks ?? null,
    })),
  })
  console.log(`Seeded ${MOCKS.length} mock tests`)

  // Practice entries
  await db.practiceEntry.createMany({
    data: PRACTICE.map((p) => ({
      userId: user.id,
      date: daysAgo(p.d),
      subject: p.s,
      chapter: p.ch,
      topic: p.topic,
      difficulty: p.diff,
      examCategory: p.cat,
      attempted: p.att,
      correct: p.corr,
      incorrect: p.att - p.corr,
      bookmarked: p.bm ?? false,
      questionRef: p.ref ?? null,
      notes: p.notes ?? null,
    })),
  })
  console.log(`Seeded ${PRACTICE.length} practice entries`)

  // Mistakes
  await db.mistake.createMany({
    data: MISTAKES.map((mk) => ({
      userId: user.id,
      date: daysAgo(mk.d),
      subject: mk.s,
      chapter: mk.ch,
      questionRef: mk.ref ?? null,
      type: mk.type,
      description: mk.desc,
      solution: mk.sol,
      source: mk.src,
      status: mk.resolved ? 'RESOLVED' : 'OPEN',
      resolvedAt: mk.resolved ? daysAgo(mk.d - 3) : null,
    })),
  })
  console.log(`Seeded ${MISTAKES.length} mistakes`)

  // Goals
  const goalRows = [
    { title: 'Solve 30 practice questions every day', category: 'DAILY', targetValue: 30, currentValue: 22, unit: 'questions', deadline: null as Date | null, status: 'ACTIVE', completedAt: null as Date | null },
    { title: 'Deep-study 6 hours daily', category: 'DAILY', targetValue: 6, currentValue: 6, unit: 'hours', deadline: null, status: 'COMPLETED', completedAt: daysAgo(2) },
    { title: 'Complete Electrochemistry + Ionic Equilibrium 2nd revision', category: 'WEEKLY', targetValue: 2, currentValue: 1, unit: 'chapters', deadline: daysAgo(-6), status: 'ACTIVE', completedAt: null },
    { title: 'Finish Organic Chemistry module notes', category: 'WEEKLY', targetValue: 5, currentValue: 3, unit: 'chapters', deadline: daysAgo(-10), status: 'ACTIVE', completedAt: null },
    { title: 'Complete Rotational Mechanics chapter', category: 'CHAPTER', targetValue: 1, currentValue: 1, unit: 'chapter', deadline: daysAgo(-3), status: 'COMPLETED', completedAt: daysAgo(5) },
    { title: 'Attempt 8 mock tests this month', category: 'MOCK', targetValue: 8, currentValue: 4, unit: 'tests', deadline: daysAgo(-9), status: 'ACTIVE', completedAt: null },
    { title: 'Score 220+ in the next full mock', category: 'MOCK', targetValue: 220, currentValue: 215, unit: 'marks', deadline: daysAgo(-5), status: 'ACTIVE', completedAt: null },
    { title: '2nd revision of all Physics formula sheets', category: 'REVISION', targetValue: 26, currentValue: 12, unit: 'chapters', deadline: daysAgo(-20), status: 'ACTIVE', completedAt: null },
  ]
  await db.goal.createMany({ data: goalRows.map((g) => ({ ...g, userId: user.id })) })
  console.log(`Seeded ${goalRows.length} goals`)

  // Revision chapters — deterministic realistic spread
  const now = Date.now()
  const weakChapters = new Set(['Rotational Mechanics', '3D Geometry', 'Coordination Compounds', 'Definite Integration'])
  const rcRows: Prisma.RevisionChapterCreateManyInput[] = []
  const rlRows: Prisma.RevisionLogCreateManyInput[] = []
  for (const subject of ['PHYSICS', 'CHEMISTRY', 'MATHEMATICS'] as const) {
    const list = CHAPTERS[subject].filter((c) => c !== 'Physical Constants')
    for (let idx = 0; idx < list.length; idx++) {
      const chapter = list[idx]
      // ~35% completed, ~20% in progress, rest not started; spread across index for realism
      const bucket = idx % 7
      const status = bucket <= 2 ? 'COMPLETED' : bucket === 3 || bucket === 4 ? 'IN_PROGRESS' : 'NOT_STARTED'
      const revisionCount = status === 'COMPLETED' ? (idx % 3 === 0 ? 2 : idx % 5 === 0 ? 3 : 1) : status === 'IN_PROGRESS' ? 1 : 0
      const lastRevisedAt = revisionCount > 0 ? new Date(now - (3 + idx * 2 + (subject === 'CHEMISTRY' ? 5 : 0)) * 86400000) : null
      const isWeak = weakChapters.has(chapter)
      rcRows.push({
        userId: user.id,
        subject,
        chapter,
        status,
        revisionCount,
        lastRevisedAt,
        targetDate: status !== 'COMPLETED' && idx % 4 === 1 ? new Date(now + (7 + idx) * 86400000) : null,
        formulaRevised: revisionCount >= 2,
        notes: isWeak ? 'Marked weak from mock analysis — prioritise.' : null,
      })
      if (revisionCount > 0) {
        for (let r = 0; r < revisionCount; r++) {
          rlRows.push({
            userId: user.id,
            subject,
            chapter,
            kind: r === 0 ? 'CHAPTER' : 'FORMULA',
            detail: r === 0 ? 'Full chapter revision' : 'Formula sheet revision',
            date: new Date((lastRevisedAt?.getTime() ?? now) - (revisionCount - 1 - r) * 14 * 86400000),
          })
        }
      }
    }
  }
  await db.revisionChapter.createMany({ data: rcRows })
  await db.revisionLog.createMany({ data: rlRows })
  console.log(`Seeded ${rcRows.length} revision chapters + ${rlRows.length} revision logs`)

  // Collections — populated from the real formula library
  const pickFormulas = async (subject: string, chapter: string, take: number) => {
    const list = await db.formula.findMany({ where: { subject, chapter }, take, orderBy: { sortOrder: 'asc' } })
    return list.map((f) => f.id)
  }
  const c1 = await db.collection.create({
    data: { userId: user.id, name: 'Last-Day Revision', description: 'One-glance sheet before every mock: the formulas I keep forgetting.' },
  })
  const ids1 = [
    ...(await pickFormulas('MATHEMATICS', 'Definite Integration', 4)),
    ...(await pickFormulas('PHYSICS', 'Rotational Mechanics', 4)),
    ...(await pickFormulas('CHEMISTRY', 'Ionic Equilibrium', 4)),
  ]
  await db.collectionItem.createMany({ data: ids1.map((fid) => ({ collectionId: c1.id, formulaId: fid })) })

  const c2 = await db.collection.create({
    data: { userId: user.id, name: 'Weak Spots', description: 'Formulas from chapters flagged by mock analysis.' },
  })
  const ids2 = [
    ...(await pickFormulas('PHYSICS', 'Rotational Mechanics', 6)),
    ...(await pickFormulas('MATHEMATICS', '3D Geometry', 5)),
    ...(await pickFormulas('CHEMISTRY', 'Coordination Compounds', 5)),
  ]
  await db.collectionItem.createMany({ data: ids2.map((fid) => ({ collectionId: c2.id, formulaId: fid })) })

  // Bookmark some formulas for the demo user
  const bookmarkTargets = await db.formula.findMany({
    where: {
      OR: [
        { subject: 'MATHEMATICS', chapter: { in: ['Quadratic Equations', 'Probability', 'Complex Numbers'] } },
        { subject: 'PHYSICS', chapter: { in: ['Modern Physics', 'Electrostatics'] } },
        { subject: 'CHEMISTRY', chapter: { in: ['Chemical Kinetics & Radioactivity', 'GOC - Electronic Effects'] } },
      ],
    },
    take: 24,
    orderBy: { sortOrder: 'asc' },
  })
  await db.formulaUserState.createMany({
    data: bookmarkTargets.map((f, i) => ({
      userId: user.id,
      formulaId: f.id,
      bookmarked: i % 3 !== 2,
      revised: i % 4 === 0,
      revisedAt: i % 4 === 0 ? daysAgo(4 + i) : null,
    })),
  })
  console.log(`Bookmarked ${bookmarkTargets.length} formulas`)
}

async function seedSheets() {
  const dir = path.join(process.cwd(), 'public', 'pdfs')
  let added = 0
  let order = 0
  for (const s of SHEET_FILES) {
    const kind = s.kind ?? 'PDF'
    const existing = await db.sheet.findFirst({ where: { fileName: s.fileName, kind }, select: { id: true } })
    if (existing) {
      order++
      continue
    }
    const bytes = await readFile(path.join(dir, s.fileName))
    await db.sheet.create({
      data: {
        title: s.title,
        subject: s.subject,
        chapter: s.chapter,
        description: s.description,
        kind, // 'PDF' = Sheets tab, 'NOTE' = Short Notes tab
        fileName: s.fileName,
        mimeType: 'application/pdf',
        sizeBytes: bytes.byteLength,
        data: bytes,
        sortOrder: order,
      },
    })
    added++
    order++
  }
  console.log(`Sheets: imported ${added} PDFs (${await db.sheet.count()} total in library)`)
}

async function main() {
  await seedFormulas()
  await seedSheets()
  await seedDemoUser()
  const counts = await Promise.all([
    db.formula.count(),
    db.user.count(),
    db.mockTest.count(),
    db.practiceEntry.count(),
    db.mistake.count(),
    db.goal.count(),
    db.revisionChapter.count(),
    db.sheet.count(),
  ])
  console.log(`Summary: formulas=${counts[0]} users=${counts[1]} mocks=${counts[2]} practice=${counts[3]} mistakes=${counts[4]} goals=${counts[5]} revisionChapters=${counts[6]} sheets=${counts[7]}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
