// Remove duplicate NOTE entries: for each fileName group, keep the earliest
// created row, delete the later ones. Dry-run first unless --apply is passed.
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()
const apply = process.argv.includes('--apply')

const dupes = await db.sheet.findMany({
  where: { fileName: { in: ['22CurrentElectricity.pdf', '23MovingChargesandMagnetism.pdf'] } },
  select: { id: true, title: true, fileName: true, sizeBytes: true, createdAt: true, subject: true },
  orderBy: [{ fileName: 'asc' }, { createdAt: 'asc' }],
})

const groups = new Map()
for (const r of dupes) {
  if (!groups.has(r.fileName)) groups.set(r.fileName, [])
  groups.get(r.fileName).push(r)
}

for (const [file, rows] of groups) {
  if (rows.length < 2) { console.log(`no dupe for ${file}`); continue }
  // sanity: all rows identical apart from id/createdAt?
  const same = rows.every((r) => r.sizeBytes === rows[0].sizeBytes && r.title === rows[0].title)
  console.log(`\n${file}: ${rows.length} copies (identical content: ${same})`)
  for (const r of rows) console.log(`   ${r.createdAt.toISOString()}  ${r.id}`)
  const [keep, ...remove] = rows
  for (const r of remove) {
    if (apply) {
      await db.sheet.delete({ where: { id: r.id } })
      console.log(`   DELETED ${r.id}`)
    } else {
      console.log(`   WOULD DELETE ${r.id}`)
    }
  }
  console.log(`   kept ${keep.id} (${keep.createdAt.toISOString()})`)
}

if (!apply) console.log('\nDRY RUN — rerun with --apply to delete.')
const count = await db.sheet.count({ where: { kind: 'NOTE' } })
console.log(`\nNOTE rows total now: ${count}`)
await db.$disconnect()
