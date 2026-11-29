// End-to-end verification of the per-user delete / admin hard-delete semantics.
// Creates a throwaway test note + throwaway admin user, exercises the API with
// two sessions, then cleans up after itself. Read-only for real user data.
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()
const BASE = 'http://localhost:3000'
let failures = 0

function check(label, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}${extra ? `  ${extra}` : ''}`)
  if (!cond) failures++
}

async function login(username, password) {
  const jar = `${BASE.replace(/[^a-z]/g, '')}-${username}-cookies.txt`
  const j = `/tmp/e2e-${username}.txt`
  const csrf = JSON.parse(await (await fetch(`${BASE}/api/auth/csrf`, { headers: { cookie: (await fetch(`${BASE}/api/auth/csrf`)).headers.get('set-cookie') ?? '' } })).text())
  const res = await fetch(`${BASE}/api/auth/callback/credentials`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: csrfCookie },
    body: new URLSearchParams({ csrfToken: csrf.csrfToken, username, password, callbackUrl: BASE, json: 'true' }),
    redirect: 'manual',
  })
  return { cookie: parseSession(res), jarFile: j }
}
let csrfCookie = ''
async function getCsrf() {
  const r = await fetch(`${BASE}/api/auth/csrf`)
  csrfCookie = r.headers.get('set-cookie') ?? ''
  return (await r.json()).csrfToken
}
function parseSession(res) {
  const set = res.headers.getSetCookie?.() ?? []
  return set.map((c) => c.split(';')[0]).join('; ')
}

const csrf = await getCsrf()

async function credLogin(username, password) {
  const r = await fetch(`${BASE}/api/auth/callback/credentials`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: csrfCookie },
    body: new URLSearchParams({ csrfToken: csrf, username, password, callbackUrl: `${BASE}/`, json: 'true' }),
    redirect: 'manual',
  })
  const cookies = (r.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ')
  return cookies
}

/* ---------- 1. real regular user (demo) hides a note ---------- */
const demoCookie = await credLogin('demo', 'demo1234')
check('demo login', demoCookie.includes('session-token') || demoCookie.includes('authjs'))

const created = await fetch(`${BASE}/api/sheets`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', cookie: demoCookie },
  body: JSON.stringify({ title: 'PERM-TEST note (safe to remove)', subject: 'GENERAL', noteContent: 'temporary verification note' }),
})
const note = await created.json()
check('demo created test note', created.status === 201 && !!note.id, `id=${note.id ?? '?'}`)
check('note has uploaderId = demo', note.uploaderId === 'cmwwg3rzf00topnm18xd1u4r4')

// Clean up leftovers from any previous partial run.
const stale = await db.sheet.findMany({ where: { title: 'PERM-TEST note (safe to remove)' }, select: { id: true } })
if (stale.length > 0) {
  await db.sheetUserState.deleteMany({ where: { sheetId: { in: stale.map((s) => s.id) } } })
  await db.sheet.deleteMany({ where: { id: { in: stale.map((s) => s.id) } } })
  console.log(`cleaned ${stale.length} stale test note(s) from a previous run`)
}
// Re-create after cleanup so the id we test with is always live.
const recreated = await fetch(`${BASE}/api/sheets`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', cookie: demoCookie },
  body: JSON.stringify({ title: 'PERM-TEST note (safe to remove)', subject: 'GENERAL', noteContent: 'temporary verification note' }),
})
const note2 = await recreated.json()
if (recreated.status === 201 && note2.id) { Object.assign(note, { id: note2.id, uploaderId: note2.uploaderId }) }

const del = await fetch(`${BASE}/api/sheets/${note.id}`, { method: 'DELETE', headers: { cookie: demoCookie } })
const delBody = await del.json()
check('demo delete returns scope=self', del.status === 200 && delBody.scope === 'self')

const row = await db.sheet.findUnique({ where: { id: note.id }, select: { id: true } })
const state = await db.sheetUserState.findUnique({ where: { userId_sheetId: { userId: 'cmwwg3rzf00topnm18xd1u4r4', sheetId: note.id } } })
check('sheet row still exists in DB', !!row)
check('hide-marker created for demo', state?.deleted === true)

const demoList = await (await fetch(`${BASE}/api/sheets`, { headers: { cookie: demoCookie } })).json()
check('list hidden for demo', !demoList.sheets.some((s) => s.id === note.id))

/* ---------- 2. throwaway admin hard-deletes it ---------- */
const { hashPassword } = await import('node:crypto').then((crypto) => ({
  hashPassword: (pw) => {
    const salt = crypto.randomBytes(16).toString('hex')
    return `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`
  },
}))
await db.user.deleteMany({ where: { username: 'e2e-temp-admin' } })
const admin = await db.user.create({ data: { name: 'E2E Temp Admin', username: 'e2e-temp-admin', passwordHash: hashPassword('testpass123'), role: 'ADMIN' } })

const adminCookie = await credLogin('e2e-temp-admin', 'testpass123')
check('temp admin login', adminCookie.includes('session-token') || adminCookie.includes('authjs'))

const adminList = await (await fetch(`${BASE}/api/sheets`, { headers: { cookie: adminCookie } })).json()
check('admin still sees the hidden note', adminList.sheets.some((s) => s.id === note.id))

const admDel = await fetch(`${BASE}/api/sheets/${note.id}`, { method: 'DELETE', headers: { cookie: adminCookie } })
const admDelBody = await admDel.json()
check('admin delete returns scope=all', admDel.status === 200 && admDelBody.scope === 'all')

const rowGone = await db.sheet.findUnique({ where: { id: note.id }, select: { id: true } })
const statesGone = await db.sheetUserState.findMany({ where: { sheetId: note.id } })
check('sheet row gone for everyone', !rowGone)
check('per-user states cascaded away', statesGone.length === 0)
await db.user.delete({ where: { id: admin.id } })

/* ---------- 3. registration invite lock ---------- */
const noCode = await fetch(`${BASE}/api/auth/register`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ name: 'X', username: 'e2enocode', password: 'testpass123' }),
})
check('register without code rejected', noCode.status === 400)

const badCode = await fetch(`${BASE}/api/auth/register`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ name: 'X', username: 'e2ebadcode', password: 'testpass123', inviteCode: 'WRONG' }),
})
check('register with wrong code rejected', badCode.status === 400)

const goodCode = await fetch(`${BASE}/api/auth/register`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ name: 'E2E Code Test', username: 'e2egoodcode', password: 'testpass123', inviteCode: 'APEXJEE2026' }),
})
check('register with correct code works', goodCode.status === 201)
await db.user.deleteMany({ where: { username: { in: ['e2egoodcode', 'e2enocode', 'e2ebadcode'] } } })

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECKS FAILED`)
await db.$disconnect()
process.exit(failures === 0 ? 0 : 1)
