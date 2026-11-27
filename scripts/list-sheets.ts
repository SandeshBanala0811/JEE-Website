/* List all Sheet rows: title, kind, subject, chapter, fileName, size */
import { PrismaClient } from '@prisma/client'

const url = process.env.SUPABASE_DIRECT_URL || process.env.SUPABASE_DATABASE_URL
const db = new PrismaClient({ datasources: { db: { url: url as string } } })

async function main() {
  const sheets = await db.sheet.findMany({
    orderBy: [{ kind: 'asc' }, { subject: 'asc' }, { createdAt: 'asc' }],
    select: {
      id: true, title: true, kind: true, subject: true, chapter: true,
      fileName: true, sizeBytes: true, createdAt: true,
    },
  })
  for (const s of sheets) {
    console.log(
      `${s.kind.padEnd(4)} | ${s.subject.padEnd(11)} | ${s.title.padEnd(42)} | ch=${(s.chapter ?? '-').padEnd(22)} | file=${(s.fileName ?? '-')} | ${(s.sizeBytes / 1024).toFixed(0)}KB | ${s.id}`
    )
  }
  console.log(`\nTotal: ${sheets.length}`)
}

main().catch((e) => { console.error(e); process.exit(1) }).finally(() => db.$disconnect())
