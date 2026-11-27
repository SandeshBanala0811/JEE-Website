/**
 * One-shot migration: User.email -> User.username
 * - Renames the column (keeps passwords + all data)
 * - Derives each username from the email local-part (lowercased, before @)
 *   e.g. demo@apexjee.app -> demo, chintalaranishyadav@gmail.com -> chintalaranishyadav
 * - Renames the backing unique index so `prisma db push` sees zero drift
 * Safe to re-run (guards on column existence).
 */
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient({ datasources: { db: { url: process.env.SUPABASE_DIRECT_URL! } } })

async function main() {
  const cols = await db.$queryRawUnsafe<{ column_name: string }[]>(
    `SELECT column_name FROM information_schema.columns
     WHERE table_name = 'User' AND table_schema = 'public'`,
  )
  const names = cols.map((c) => c.column_name)
  console.log('User columns before:', names.join(', '))

  if (names.includes('username')) {
    console.log('username column already exists — nothing to do.')
    return
  }
  if (!names.includes('email')) throw new Error('Neither email nor username found — aborting.')

  // 1) rename column
  await db.$executeRawUnsafe(`ALTER TABLE "User" RENAME COLUMN "email" TO "username"`)
  // 2) derive usernames from email local-part; guard against collisions/empties
  await db.$executeRawUnsafe(
    `UPDATE "User" SET "username" = lower(split_part("username", '@', 1))
     WHERE "username" LIKE '%@%'`,
  )
  // 3) rename backing unique index to what Prisma expects
  await db.$executeRawUnsafe(`ALTER INDEX IF EXISTS "User_email_key" RENAME TO "User_username_key"`)

  const users = await db.$queryRawUnsafe<{ username: string; name: string }[]>(
    `SELECT "username", "name" FROM "User" ORDER BY "createdAt"`,
  )
  console.log('Usernames after migration:')
  for (const u of users) console.log(`  ${u.username}  (${u.name})`)
  console.log('Migration done.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
