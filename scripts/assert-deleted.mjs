// Assert a sheet row and its per-user states are really gone from the DB.
import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()
const id = process.argv[2]
const sheet = await db.sheet.findUnique({ where: { id } })
const states = await db.sheetUserState.findMany({ where: { sheetId: id } })
console.log(!sheet && states.length === 0 ? 'clean' : `sheet=${!!sheet} states=${states.length}`)
await db.$disconnect()
