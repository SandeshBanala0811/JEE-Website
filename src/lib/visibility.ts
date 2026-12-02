import { db } from '@/lib/db'

/** Shared-library visibility rules (Sheets, Short Notes, PYQs):
 *
 *  - Admins see and manage everything.
 *  - Global content (no uploader — seeded) is visible to everyone.
 *  - A file uploaded by an ADMIN is published to everyone.
 *  - A file uploaded by a regular user is visible to that user only.
 */

export async function isAdminUser(userId: string): Promise<boolean> {
  const me = await db.user.findUnique({ where: { id: userId }, select: { role: true } })
  return me?.role === 'ADMIN'
}

export async function adminUserIds(): Promise<string[]> {
  const admins = await db.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } })
  return admins.map((a) => a.id)
}

/** Prisma filter: library rows a non-admin viewer is allowed to see. */
export function visibleToViewer(userId: string, adminIds: string[]) {
  return {
    OR: [
      { uploaderId: null }, // seeded / global content
      { uploaderId: userId }, // own uploads
      ...(adminIds.length > 0 ? [{ uploaderId: { in: adminIds } }] : []), // admin uploads are published to everyone
    ],
  }
}

/** Can this viewer open this item's file? */
export function canViewFile(uploaderId: string | null, userId: string, adminIdSet: Set<string>): boolean {
  return uploaderId === null || uploaderId === userId || adminIdSet.has(uploaderId)
}

/** Can this viewer edit (rename / retag) this item? Owner or admin only. */
export function canManageFile(uploaderId: string | null, userId: string, isAdmin: boolean): boolean {
  return isAdmin || uploaderId === userId
}
