// List all Sheet rows (notes + formula sheets) with subject info — no PDF bytes.
// Read-only diagnostic.
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

const rows = await db.sheet.findMany({
  orderBy: [{ subject: 'asc' }, { kind: 'asc' }, { title: 'asc' }],
  select: {
    id: true,
    title: true,
    subject: true,
    chapter: true,
    kind: true,
    fileName: true,
    sizeBytes: true,
    createdAt: true,
  },
})

for (const r of rows) {
  const mb = (r.sizeBytes / (1024 * 1024)).toFixed(1)
  console.log(
    `${r.subject.padEnd(11)} ${r.kind.padEnd(5)} ${mb.padStart(6)}MB  ${r.title}  [chapter=${r.chapter ?? '-'}]  [file=${r.fileName ?? '-'}]  ${r.id}`
  )
}
console.log(`\ntotal: ${rows.length}`)
await db.$disconnect()
