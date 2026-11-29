/* Dry-run of seedSheets idempotency: every SHEET_FILES (fileName, kind) must already exist in DB. */
import { PrismaClient } from '@prisma/client'
import { SHEET_FILES } from '../src/lib/chapter-pdfs'

const url = process.env.SUPABASE_DIRECT_URL || process.env.SUPABASE_DATABASE_URL
const db = new PrismaClient({ datasources: { db: { url: url as string } } })

async function main() {
  let ok = 0
  const problems: string[] = []
  for (const s of SHEET_FILES) {
    const kind = s.kind ?? 'PDF'
    const row = await db.sheet.findFirst({ where: { fileName: s.fileName, kind }, select: { id: true, title: true } })
    if (row) ok++
    else problems.push(`${kind} ${s.fileName} ("${s.title}")`)
  }
  console.log(`SHEET_FILES entries found in DB with matching kind: ${ok}/${SHEET_FILES.length}`)
  if (problems.length) {
    console.log('MISSING (seed would create these):')
    for (const p of problems) console.log('  - ' + p)
    process.exit(1)
  }
  console.log('Re-seed is idempotent — no duplicates would be created.')
}
main().catch((e) => { console.error(e); process.exit(1) }).finally(() => db.$disconnect())
