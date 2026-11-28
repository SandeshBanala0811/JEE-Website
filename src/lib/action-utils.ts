import { requireAuth } from '@/lib/api-helpers'

/**
 * Shared plumbing for Server Actions (Phase 3).
 *
 * Actions mirror the validation of their /api counterparts, but instead of
 * returning NextResponse errors they THROW — TanStack Query mutations surface
 * `error.message` through the existing toast handlers.
 */

/** Validation / authorisation errors: shown to the user verbatim. */
export class ActionError extends Error {}

type AuthedSession = NonNullable<Awaited<ReturnType<typeof requireAuth>>>

export async function assertAuth(): Promise<AuthedSession> {
  const session = await requireAuth()
  if (!session?.user?.id) throw new ActionError('You are not signed in.')
  return session
}

/** Serialise Prisma output to the wire shape (Date -> ISO string, same as JSON). */
export function serialize<T>(value: unknown): T {
  return JSON.parse(JSON.stringify(value)) as T
}

/** Wrap unexpected failures in a generic, toast-friendly error. */
export function fail(e: unknown): never {
  console.error('server action failed', e)
  throw new Error('Something went wrong. Please try again.')
}
