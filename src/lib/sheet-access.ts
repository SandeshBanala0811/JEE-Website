import type { Prisma } from '@prisma/client'

export function sheetAccessWhere(userId: string): Prisma.SheetWhereInput {
  return {
    OR: [
      { kind: { not: 'NOTE' } },
      { uploaderId: null },
      { uploaderId: userId },
    ],
  }
}
