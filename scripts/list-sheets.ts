// One-off: list current Sheet + PYQ rows to understand data state before splitting the tab.
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

const sheets = await db.sheet.findMany({
  select: { id: true, title: true, subject: true, chapter: true, kind: true, fileName: true, sizeBytes: true, data: true, noteContent: true },
  orderBy: [{ kind: 'asc' }, { createdAt: 'asc' }],
})
console.log(`=== SHEETS (${sheets.length}) ===`)
for (const s of sheets) {
  const hasPdf = !!s.data
  const noteLen = s.noteContent?.length ?? 0
  console.log(
    `[${s.kind}] ${s.title} | subj=${s.subject} | ch=${s.chapter ?? '-'} | ${((s.sizeBytes ?? 0) / 1024).toFixed(0)}KB | pdfBytes=${hasPdf} | noteChars=${noteLen}`
  )
}

const pyqs = await db.pYQ.findMany({ select: { id: true, title: true, subject: true, year: true, exam: true }, orderBy: { createdAt: 'asc' } })
console.log(`\n=== PYQS (${pyqs.length}) ===`)
for (const p of pyqs) console.log(`${p.title} | subj=${p.subject} | yr=${p.year ?? '-'} | exam=${p.exam}`)

const users = await db.user.findMany({ select: { username: true }, orderBy: { createdAt: 'asc' } })
console.log(`\nUSERS: ${users.map((u) => u.username).join(', ')}`)

await db.$disconnect()
