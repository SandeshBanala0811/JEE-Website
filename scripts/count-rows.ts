// Check row counts in Supabase after interrupted seed.
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

const [formulas, users, mocks, practice, mistakes, goals, revCh, revLogs, states, collections] = await Promise.all([
  db.formula.count(),
  db.user.count(),
  db.mockTest.count(),
  db.practiceEntry.count(),
  db.mistake.count(),
  db.goal.count(),
  db.revisionChapter.count(),
  db.revisionLog.count(),
  db.formulaUserState.count(),
  db.collection.count(),
])
console.log(JSON.stringify({ formulas, users, mocks, practice, mistakes, goals, revCh, revLogs, states, collections }))

await db.$disconnect()
