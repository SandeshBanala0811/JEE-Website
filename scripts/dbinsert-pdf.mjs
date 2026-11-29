import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()
const s = await db.sheet.create({
  data: {
    title: 'ZZZ delete-me test pdf',
    subject: 'GENERAL',
    kind: 'PDF',
    fileName: 'test.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 8,
    data: Buffer.from('%PDF-1.4 test'),
  },
  select: { id: true },
})
console.log(JSON.stringify(s))
await db.$disconnect()
