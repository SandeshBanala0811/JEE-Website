/* Peek at written NOTE rows (no file bytes) */
import { PrismaClient } from '@prisma/client'
const url = process.env.SUPABASE_DIRECT_URL || process.env.SUPABASE_DATABASE_URL
const db = new PrismaClient({ datasources: { db: { url: url as string } } })

async function main() {
  const notes = await db.sheet.findMany({ where: { kind: 'NOTE', data: null }, select: { id: true, title: true, subject: true, noteContent: true, createdAt: true } })
  for (const n of notes) {
    console.log(`--- ${n.title} (${n.subject}) created=${n.createdAt.toISOString()}`)
    console.log((n.noteContent ?? '').slice(0, 400))
  }
}
main().catch((e) => { console.error(e); process.exit(1) }).finally(() => db.$disconnect())
