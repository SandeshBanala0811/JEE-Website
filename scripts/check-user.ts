import { PrismaClient } from '@prisma/client'

// bun auto-loads .env, so PrismaClient picks up DATABASE_URL on its own.
const db = new PrismaClient()
const users = await db.user.findMany({ select: { id: true, name: true, username: true } })
console.log('user count:', users.length)
for (const u of users) console.log(` - ${u.username} (${u.name})`)
await db.$disconnect()
