// Quick connectivity probe against the Supabase Postgres instance.
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

const ver = await db.$queryRaw<Array<{ version: string }>>`SELECT version()`
console.log('CONNECTED:', String(ver[0]?.version).slice(0, 60))

const tables = await db.$queryRaw<Array<{ count: bigint }>>`
  SELECT count(*) AS count FROM information_schema.tables
  WHERE table_schema = 'public'`
console.log('public tables:', tables[0]?.count)

await db.$disconnect()
