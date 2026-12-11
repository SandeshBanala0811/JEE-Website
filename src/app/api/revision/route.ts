import { requireAuth, unauthorized, serverError, timedReadJson } from '@/lib/api-helpers'
import { readRevision } from '@/lib/server-data'

export async function GET() {
  const startedAt = performance.now()
  const session = await requireAuth()
  if (!session) return unauthorized()
  const readStartedAt = performance.now()
  try {
    return timedReadJson(await readRevision(session.user.id), startedAt, readStartedAt)
  } catch (e) {
    console.error('GET revision', e)
    return serverError()
  }
}
