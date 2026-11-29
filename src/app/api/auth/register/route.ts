import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/password'
import { badRequest, serverError } from '@/lib/api-helpers'

// 3-24 chars, starts with a letter/number; lowercase letters, digits, dot, underscore, hyphen
const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,23}$/

/** Invite-only registration: set INVITE_CODE in the environment to open sign-ups.
 *  When the variable is unset, registration is closed entirely (safe default in production). */
export async function POST(req: Request) {
  try {
    const body = await req.json()
    const INVITE_CODE = process.env.INVITE_CODE

    if (!INVITE_CODE) {
      return badRequest('Registration is closed. Ask the admin for an invite code.')
    }
    if (typeof body.inviteCode !== 'string' || body.inviteCode.trim() !== INVITE_CODE) {
      return badRequest('Invalid invite code. Ask the admin for the current one.')
    }

    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''

    if (!name || name.length > 60) return badRequest('Please enter your name (max 60 characters).')
    if (!USERNAME_RE.test(username)) {
      return badRequest('Username must be 3-24 characters: letters, numbers, dot, underscore or hyphen, starting with a letter or number.')
    }
    if (password.length < 8) return badRequest('Password must be at least 8 characters long.')

    const existing = await db.user.findUnique({ where: { username } })
    if (existing) return badRequest('This username is already taken. Try another one.')

    const user = await db.user.create({
      data: { name, username, passwordHash: hashPassword(password) },
      select: { id: true, username: true, name: true },
    })

    return NextResponse.json({ ok: true, user }, { status: 201 })
  } catch (e) {
    console.error('register error', e)
    return serverError('Could not create the account. Please try again.')
  }
}
