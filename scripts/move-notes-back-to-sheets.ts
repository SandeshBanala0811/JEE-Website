// Move the 3 short-notes PDFs back into the Formula Sheets section.
//
// User request: keep "Electronic Effects — Short Notes" in Short Notes, move the
// other three short-note PDFs (Thermodynamics, Periodic Table, Chemical Bonding)
// back to the Sheets (Formula Sheets) section.
//
// The rows keep their titles/bytes; only `kind` flips NOTE -> PDF and `fileName`
// is realigned to the canonical public/pdfs name so scripts/seed/run-seed.ts
// (which checks fileName + kind) stays idempotent on this database.
// Idempotent: only rows still in kind='NOTE' with the old upload fileNames match.
import { PrismaClient } from '@prisma/client'

const url = process.env.SUPABASE_DIRECT_URL || process.env.SUPABASE_DATABASE_URL
const db = new PrismaClient({ datasources: { db: { url: url as string } } })

// old upload fileName -> canonical public/pdfs fileName
const TO_SHEETS: Array<[string, string]> = [
  ['PhysicsThermodynamicsFormulaSheet.pdf', 'physics-thermodynamics.pdf'],
  ['PeriodicTablePeriodicityShortNotes.pdf', 'periodic-table.pdf'],
  ['ChemicalBondingShortNotes.pdf', 'chemical-bonding.pdf'],
]
// stays a short note, but realign fileName to the canonical inventory name
const KEEP_NOTE = ['JEE_Organic_Chemistry_Electronic_Effects_Short_Notes (1).pdf', 'goc-electronic-effects.pdf'] as const

async function main() {
  for (const [oldName, canonical] of TO_SHEETS) {
    const row = await db.sheet.findFirst({ where: { fileName: oldName, kind: 'NOTE' }, select: { id: true, title: true } })
    if (!row) {
      console.log(`skip (not a NOTE / already moved): ${oldName}`)
      continue
    }
    await db.sheet.update({ where: { id: row.id }, data: { kind: 'PDF', fileName: canonical } })
    console.log(`moved to Sheets (PDF): "${row.title}" [fileName -> ${canonical}]`)
  }

  const [noteOld, noteNew] = KEEP_NOTE
  const note = await db.sheet.findFirst({ where: { fileName: noteOld, kind: 'NOTE' }, select: { id: true, title: true } })
  if (note) {
    await db.sheet.update({ where: { id: note.id }, data: { fileName: noteNew } })
    console.log(`kept in Short Notes (NOTE): "${note.title}" [fileName -> ${noteNew}]`)
  } else {
    console.log(`skip: electronic-effects note not found under old fileName (ok if already realigned)`)
  }

  const byKind = await db.sheet.groupBy({ by: ['kind'], _count: true })
  console.log(`\nSheets by kind now: ${byKind.map((k) => `${k.kind}=${k._count}`).join(', ')}`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
