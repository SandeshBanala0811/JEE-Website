// Promote an account to ADMIN (or demote with --demote). Usage:
//   node scripts/set-admin.mjs sandesh            → ADMIN
//   node scripts/set-admin.mjs sandesh --demote   → USER
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()
const username = process.argv[2]
const demote = process.argv.includes('--demote')

if (!username) { console.error('usage: node scripts/set-admin.mjs <username> [--demote]'); process.exit(1) }

const user = await db.user.findUnique({ where: { username }, select: { id: true, username: true, name: true, role: true } })
if (!user) { console.error(`no such user: ${username}`); process.exit(1) }

const role = demote ? 'USER' : 'ADMIN'
await db.user.update({ where: { id: user.id }, data: { role } })
console.log(`${user.username} (${user.name}): ${user.role} -> ${role}`)
const all = await db.user.findMany({ where: { role: 'ADMIN' }, select: { username: true, name: true } })
console.log('admins now:', all.map((a) => `${a.username} (${a.name})`).join(', ') || 'none')
await db.$disconnect()
