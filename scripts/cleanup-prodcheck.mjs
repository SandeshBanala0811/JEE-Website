// Remove throwaway prodcheck accounts (all user-scoped rows cascade).
import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()
for (const username of process.argv.slice(2)) {
  const u = await db.user.findUnique({ where: { username } })
  if (!u) { console.log(`${username}: not found`); continue }
  await db.user.delete({ where: { id: u.id } })
  console.log(`${username}: deleted`)
}
await db.$disconnect()
