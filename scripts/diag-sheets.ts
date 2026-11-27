// Diagnostic: inspect Sheet/PYQ rows with timestamps to reconstruct what happened.
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

const sheets = await db.sheet.findMany({
  select: { id: true, title: true, kind: true, fileName: true, sizeBytes: true, createdAt: true, updatedAt: true },
  orderBy: { createdAt: 'asc' },
})
console.log(`=== SHEETS (${sheets.length}) ===`)
for (const s of sheets) {
  console.log(`[${s.kind}] "${s.title}" | file=${s.fileName ?? '-'} | created=${s.createdAt.toISOString()} | updated=${s.updatedAt.toISOString()}`)
}

const pyqCount = await db.pYQ.count()
console.log(`\nPYQ count: ${pyqCount}`)

const users = await db.user.findMany({ select: { username: true, createdAt: true }, orderBy: { createdAt: 'asc' } })
console.log(`USERS (${users.length}): ${users.map((u) => `${u.username}@${u.createdAt.toISOString()}`).join(', ')}`)

await db.$disconnect()
