// Move the three Inorganic Chemistry notes that were mis-categorized as PHYSICS
// into CHEMISTRY. Subject only; titles/files untouched. Idempotent: only touches
// rows still marked PHYSICS with these exact ids.
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

const targets = [
  { id: 'cmx1vw19w0007ou0aoxtvstbj', title: 'IC 08 Metallurgy' },
  { id: 'cmx1vwel50008ou0ayc3vxkb1', title: 'IC 09 Qualitative Analysis' },
  { id: 'cmx1vwsi90009ou0ayhmao7sa', title: 'IC 10 Environmental Chemistry' },
]

for (const t of targets) {
  const row = await db.sheet.findUnique({ where: { id: t.id }, select: { title: true, subject: true } })
  if (!row) { console.log(`SKIP (missing): ${t.title}`); continue }
  if (row.subject === 'CHEMISTRY') { console.log(`SKIP (already chemistry): ${row.title}`); continue }
  await db.sheet.update({ where: { id: t.id }, data: { subject: 'CHEMISTRY' } })
  console.log(`MOVED: ${row.title}  PHYSICS -> CHEMISTRY`)
}

const counts = await db.sheet.groupBy({ by: ['subject', 'kind'], _count: true, orderBy: [{ subject: 'asc' }, { kind: 'asc' }] })
console.log('\nFinal counts:')
for (const c of counts) console.log(`  ${c.subject.padEnd(11)} ${c.kind.padEnd(5)} ${c._count}`)
await db.$disconnect()
