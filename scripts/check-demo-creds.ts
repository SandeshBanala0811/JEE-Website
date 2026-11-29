/* Verify demo credentials against the DB hash using the app's own verifyPassword. */
import { PrismaClient } from '@prisma/client'
import { scryptSync, timingSafeEqual } from 'node:crypto'

const KEYLEN = 64
function verify(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const candidate = scryptSync(password, salt, KEYLEN)
  const expected = Buffer.from(hash, 'hex')
  return candidate.length === expected.length && timingSafeEqual(candidate, expected)
}

const url = process.env.SUPABASE_DIRECT_URL || process.env.SUPABASE_DATABASE_URL
const db = new PrismaClient({ datasources: { db: { url: url as string } } })

async function main() {
  const users = await db.user.findMany({ select: { username: true, name: true, passwordHash: true } })
  console.log('users:', users.map((u) => u.username).join(', '))
  const demo = users.find((u) => u.username === 'demo')
  if (!demo) {
    console.log('demo user MISSING')
    return
  }
  console.log('demo exists; verify demo1234 ->', verify('demo1234', demo.passwordHash))
}
main().catch((e) => { console.error(e); process.exit(1) }).finally(() => db.$disconnect())
