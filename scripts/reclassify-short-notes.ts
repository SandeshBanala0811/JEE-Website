// One-off: reclassify "Short Notes" PDFs from kind='PDF' (Sheets) to kind='NOTE' (Short Notes tab).
// Matches titles containing "Short Notes" (case-insensitive) that are currently file-backed sheets.
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

const targets = await db.sheet.findMany({
  where: { kind: 'PDF', title: { contains: 'Short Notes', mode: 'insensitive' } },
  select: { id: true, title: true, fileName: true, subject: true },
})

console.log(`Found ${targets.length} candidate(s):`)
for (const t of targets) console.log(`  - "${t.title}" (${t.fileName}, ${t.subject})`)

if (targets.length === 0) {
  console.log('Nothing to reclassify.')
} else {
  const res = await db.sheet.updateMany({
    where: { id: { in: targets.map((t) => t.id) } },
    data: { kind: 'NOTE' },
  })
  console.log(`Reclassified ${res.count} sheet(s) to kind='NOTE'.`)
}

// Post-state summary
const byKind = await db.sheet.groupBy({ by: ['kind'], _count: true })
console.log('Sheets by kind now:', byKind.map((k) => `${k.kind}=${k._count}`).join(', '))

await db.$disconnect()
