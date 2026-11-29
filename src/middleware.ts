import { getToken } from 'next-auth/jwt'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Guards every app route with the NextAuth session cookie. The root `/`
// stays public (it is the sign-in screen). Add future public pages to the
// matcher exclusions rather than here.
export async function middleware(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })
  if (!token) {
    return NextResponse.redirect(new URL('/', req.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/dashboard',
    '/analytics',
    '/formulas',
    '/sheets',
    '/notes',
    '/pyqs',
    '/mock-tests',
    '/practice',
    '/mistakes',
    '/revision',
    '/goals',
    '/settings',
  ],
}
