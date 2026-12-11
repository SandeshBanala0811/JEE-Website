import { getServerSession } from 'next-auth'
import type { Session } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { NextResponse } from 'next/server'

export async function requireAuth(): Promise<(Session & { user: { id: string } }) | null> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  return session as Session & { user: { id: string } }
}

export function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 })
}

export function notFound(message = 'Not found') {
  return NextResponse.json({ error: message }, { status: 404 })
}

export function serverError(message = 'Something went wrong') {
  return NextResponse.json({ error: message }, { status: 500 })
}

export function parseDate(value: unknown): Date | null {
  if (typeof value !== 'string' && !(value instanceof Date)) return null
  const d = new Date(value as string)
  return Number.isNaN(d.getTime()) ? null : d
}

export function clampInt(value: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value))
  if (Number.isNaN(n)) return fallback
  return Math.max(min, Math.min(max, Math.round(n)))
}

export function clampFloat(value: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value))
  if (Number.isNaN(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

export function timedReadJson(value: unknown, startedAt: number, readStartedAt: number) {
  const auth = (readStartedAt - startedAt).toFixed(1)
  const read = (performance.now() - readStartedAt).toFixed(1)
  return NextResponse.json(value, {
    headers: {
      'Cache-Control': 'private, no-store',
      'Server-Timing': `auth;dur=${auth}, read;dur=${read}`,
    },
  })
}
