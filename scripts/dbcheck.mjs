import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()
const sheets = await db.sheet.findMany({ select: { id: true, title: true, kind: true, subject: true, sizeBytes: true }, orderBy: { createdAt: 'asc' } })
console.log(JSON.stringify(sheets, null, 1))
await db.$disconnect()
