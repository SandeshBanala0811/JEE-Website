/**
 * Ingests chapter-wise PYQ PDFs into the global PYQ library (PYQ table).
 *
 * Default scan:  upload/  — every PDF whose name matches
 *   "…Previous Year Questions…" (ExamGOAL-style chapter-wise dumps).
 * Pass --any to ingest every PDF in the directory regardless of name,
 * and --refresh to re-parse metadata for already-ingested files.
 *
 * Metadata (subject, question count, papers covered, year span) is parsed
 * from page 1 of each PDF via pdftotext, so newly dropped files need no
 * manual data entry.
 *
 * Idempotent: a file already in the DB with the same byte size is skipped;
 * re-sending the same or updated files is always safe.
 *
 * Usage:
 *   bun scripts/ingest-pyqs.ts              # scan upload/ for PYQ-pattern PDFs
 *   bun scripts/ingest-pyqs.ts some/dir     # scan a different directory
 *   bun scripts/ingest-pyqs.ts --any        # ingest every PDF in upload/
 *   bun scripts/ingest-pyqs.ts --refresh    # refresh metadata of known files
 */
import { PrismaClient } from '@prisma/client'
import type { Prisma } from '@prisma/client'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, basename } from 'node:path'
import { execFileSync } from 'node:child_process'

// Direct (5432) connection — large binary writes are safest outside the pooler.
const db = new PrismaClient({
  datasources: { db: { url: process.env.SUPABASE_DIRECT_URL! } },
})

const args = process.argv.slice(2)
const anyMode = args.includes('--any')
const refresh = args.includes('--refresh')
const dirArg = args.find((a) => !a.startsWith('--'))
const DIR = dirArg ? dirArg : 'upload'

const SUBJECTS = ['MATHEMATICS', 'CHEMISTRY', 'PHYSICS'] as const
type Subject = (typeof SUBJECTS)[number] | 'GENERAL'

function listPdfs(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith('.pdf'))
    .filter((f) => anyMode || /previous\s+year\s+questions/i.test(f))
    .filter((f) => statSync(join(dir, f)).isFile())
    .map((f) => join(dir, f))
    .sort()
}

/** "JEE Main 3D Geometry Previous Year Questions with Answer Key.pdf" -> "3D Geometry" */
function titleFromName(file: string): string {
  const base = basename(file).replace(/\.pdf$/i, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim()
  const m = base.match(/^(?:JEE\s*Main\s+)?(.+?)\s+Previous\s+Year\s+Questions/i)
  return (m ? m[1] : base).trim() || base
}

interface Meta {
  subject: Subject
  questions: number | null
  papers: number | null
  yearFrom: number | null
  yearTo: number | null
}

/**
 * ExamGOAL cover-page stats: two stat numbers (questions, papers covered) and
 * a dashed year range, sitting between the "With answer key" badge and the
 * "INSIDE THIS PDF" list. pdftotext emits the stat grid in stream order, so
 * numbers and labels interleave — we therefore only trust the number tokens
 * and the "YYYY–YYYY" pattern inside that segment.
 */
function parseMeta(pdfPath: string): Meta {
  let text = ''
  try {
    text = execFileSync('pdftotext', ['-f', '1', '-l', '1', '-q', pdfPath, '-'], {
      encoding: 'utf8',
      timeout: 30_000,
    })
  } catch {
    text = ''
  }

  const noSpace = text.replace(/\s+/g, '').toLowerCase()
  const subject: Subject = noSpace.includes('mathematics')
    ? 'MATHEMATICS'
    : noSpace.includes('chemistry')
      ? 'CHEMISTRY'
      : noSpace.includes('physics')
        ? 'PHYSICS'
        : 'GENERAL'

  const flat = text.replace(/\s+/g, ' ').toLowerCase()
  const anchor = 'with answer key'
  const startIdx = flat.indexOf(anchor)
  const endIdx = flat.indexOf('inside this pdf')
  const stats = flat.slice(startIdx >= 0 ? startIdx + anchor.length : 0, endIdx >= 0 ? endIdx : undefined)

  const tokens = (stats.match(/\b\d[\d,]*\b/g) ?? [])
    .map((t) => Number.parseInt(t.replace(/,/g, ''), 10))
    .filter((n) => Number.isFinite(n) && n > 0 && n < 100_000)

  const years = stats.match(/(\d{4})\s*[-\u2013\u2014]\s*(\d{4})/)

  return {
    subject,
    questions: tokens[0] ?? null,
    papers: tokens[1] ?? null,
    yearFrom: years ? Number.parseInt(years[1], 10) : null,
    yearTo: years ? Number.parseInt(years[2], 10) : null,
  }
}

function describe(meta: Meta): string | null {
  const bits: string[] = []
  if (meta.questions) bits.push(`${meta.questions} questions`)
  if (meta.papers) bits.push(`${meta.papers} papers covered`)
  if (meta.yearFrom && meta.yearTo) bits.push(`${meta.yearFrom}\u2013${meta.yearTo}`)
  if (bits.length) bits.push('Answer key included')
  return bits.length ? bits.join(' \u00b7 ') : null
}

async function main() {
  const files = listPdfs(DIR)
  if (!files.length) {
    console.log(`No matching PDFs found in "${DIR}".`)
    return
  }
  console.log(`Found ${files.length} PDF(s) in "${DIR}"${anyMode ? ' (any pdf)' : ' (PYQ pattern)'}${refresh ? ' [refresh]' : ''}\n`)

  let created = 0
  let updated = 0
  let skipped = 0
  const errors: string[] = []

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    const fileName = basename(file)
    const t0 = Date.now()
    console.log(`[${new Date().toISOString()}] (${i + 1}/${files.length}) ${fileName}`)
    try {
      const sizeBytes = statSync(file).size
      const title = titleFromName(file)
      const meta = parseMeta(file)
      const description = describe(meta)

      // Dedupe on fileName OR exact title (handles re-sent " (1)" copies).
      const existing = await db.pYQ.findFirst({
        where: { OR: [{ fileName }, { title }] },
        select: { id: true, sizeBytes: true, fileName: true },
      })

      const unchanged = !!existing && existing.sizeBytes === sizeBytes && existing.fileName === fileName
      if (existing && unchanged && !refresh) {
        skipped++
        console.log(`  = skip    ${fileName} (already ingested)`)
        continue
      }

      const payload: Prisma.PYQUncheckedCreateInput = {
        title,
        subject: meta.subject,
        exam: 'MAIN',
        year: null, // chapter-wise compilation spanning many years
        description,
        fileName,
        mimeType: 'application/pdf',
        sizeBytes,
        sortOrder: i * 10,
      }

      if (existing && unchanged) {
        // Bytes unchanged — only refresh parsed metadata, skip the big write.
        await db.pYQ.update({ where: { id: existing.id }, data: payload })
        updated++
        console.log(`  ~ refresh ${fileName} -> ${meta.subject} / ${title} (${description ?? 'no meta'})`)
        continue
      }

      payload.data = new Uint8Array(readFileSync(file))

      if (existing) {
        await db.pYQ.update({ where: { id: existing.id }, data: payload })
        updated++
        console.log(`  ~ update  ${fileName} -> ${meta.subject} / ${title} (${description ?? 'no meta'})`)
      } else {
        await db.pYQ.create({ data: payload })
        created++
        console.log(`  + create  ${fileName} -> ${meta.subject} / ${title} (${description ?? 'no meta'})`)
      }
      console.log(`    ...done in ${((Date.now() - t0) / 1000).toFixed(1)}s`)
    } catch (e) {
      errors.push(fileName)
      console.error(`  ! error   ${fileName}:`, e instanceof Error ? e.message : e)
    }
  }

  const total = await db.pYQ.count()
  console.log(`\nDone. created=${created} updated=${updated} skipped=${skipped} failed=${errors.length}`)
  console.log(`PYQ library now holds ${total} paper(s).`)
  if (errors.length) process.exitCode = 1
}

main()
  .catch((e) => {
    console.error('Ingest failed:', e)
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())
