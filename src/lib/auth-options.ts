import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { db } from '@/lib/db'
import { verifyPassword } from '@/lib/password'

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: '/' },
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) return null
        const username = credentials.username.trim().toLowerCase()
        const user = await db.user.findUnique({ where: { username } })
        if (!user) return null
        if (!verifyPassword(credentials.password, user.passwordHash)) return null
        return { id: user.id, username: user.username, name: user.name }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.uid = (user as { id: string }).id
        token.username = (user as { username?: string }).username
        token.name = user.name
      }
      return token
    },
    async session({ session, token }) {
      if (session.user && token.uid) {
        session.user.id = token.uid as string
        session.user.username = (token.username as string) ?? undefined
        session.user.name = (token.name as string) ?? session.user.name
      }
      return session
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
}
