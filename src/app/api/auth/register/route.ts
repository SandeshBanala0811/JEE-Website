import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/password'
import { badRequest, serverError } from '@/lib/api-helpers'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''

    if (!name || name.length > 60) return badRequest('Please enter your name (max 60 characters).')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return badRequest('Please enter a valid email address.')
    if (password.length < 8) return badRequest('Password must be at least 8 characters long.')

    const existing = await db.user.findUnique({ where: { email } })
    if (existing) return badRequest('An account with this email already exists. Try signing in instead.')

    const user = await db.user.create({
      data: { name, email, passwordHash: hashPassword(password) },
      select: { id: true, email: true, name: true },
    })

    return NextResponse.json({ ok: true, user }, { status: 201 })
  } catch (e) {
    console.error('register error', e)
    return serverError('Could not create the account. Please try again.')
  }
}
