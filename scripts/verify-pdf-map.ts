// Verify chapter-pdfs.ts SHEET_FILES: every file must exist in public/pdfs,
// chapter names must match the canonical 82-chapter list, and no PDF on disk
// may be left out of the inventory.
import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { CHAPTERS, SUBJECTS } from '../src/lib/chapters'
import { SHEET_FILES } from '../src/lib/chapter-pdfs'

let errors = 0
const seen = new Set<string>()

for (const s of SHEET_FILES) {
  seen.add(s.fileName)
  const p = path.join(process.cwd(), 'public', 'pdfs', s.fileName)
  if (!existsSync(p)) {
    console.error(`MISSING FILE: ${s.fileName}`)
    errors++
  }
  if (!SUBJECTS.includes(s.subject)) {
    console.error(`BAD SUBJECT: ${s.subject} (${s.fileName})`)
    errors++
  }
  if (s.chapter && !(CHAPTERS[s.subject] ?? []).includes(s.chapter)) {
    console.error(`BAD CHAPTER: "${s.chapter}" not in ${s.subject} canon (${s.fileName})`)
    errors++
  }
}

const onDisk = readdirSync(path.join(process.cwd(), 'public', 'pdfs')).filter((f) => f.endsWith('.pdf'))
for (const f of onDisk) {
  if (!seen.has(f)) {
    console.error(`UNREFERENCED: ${f} exists in public/pdfs but not in SHEET_FILES`)
    errors++
  }
}

console.log(`Checked ${SHEET_FILES.length} sheets against ${onDisk.length} files on disk.`)
if (errors) {
  console.error(`${errors} problem(s) found.`)
  process.exit(1)
}
console.log('All good.')
