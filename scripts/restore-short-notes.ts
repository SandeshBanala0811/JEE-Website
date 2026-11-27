// Restore the 4 "Short Notes" PDFs into the Sheet table as kind='NOTE'.
// These rows were deleted from the live app while the Sheets/Notes split was being built.
// Idempotent: skips any file whose fileName already exists in the table.
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'

const db = new PrismaClient()

type Spec = {
  file: string
  title: string
  subject: 'PHYSICS' | 'CHEMISTRY' | 'MATHEMATICS' | 'GENERAL'
  chapter: string | null
  description: string
}

const SPECS: Spec[] = [
  {
    file: '/home/z/my-project/upload/PeriodicTablePeriodicityShortNotes.pdf',
    title: 'Periodic Table — Short Notes',
    subject: 'CHEMISTRY',
    chapter: 'Periodic Table & Periodicity',
    description: 'Periodicity trends, key exceptions and must-remember facts for quick revision.',
  },
  {
    file: '/home/z/my-project/upload/ChemicalBondingShortNotes.pdf',
    title: 'Chemical Bonding — Short Notes',
    subject: 'CHEMISTRY',
    chapter: 'Chemical Bonding',
    description: 'VSEPR, hybridisation, MOT highlights and bond parameters in one place.',
  },
  {
    file: '/home/z/my-project/upload/JEE_Organic_Chemistry_Electronic_Effects_Short_Notes (1).pdf',
    title: 'Electronic Effects — Short Notes',
    subject: 'CHEMISTRY',
    chapter: 'GOC - Electronic Effects',
    description: 'Inductive, resonance, hyperconjugation and their stability comparisons.',
  },
  {
    file: '/home/z/my-project/upload/PhysicsThermodynamicsFormulaSheet.pdf',
    title: 'Thermodynamics — Short Notes',
    subject: 'PHYSICS',
    chapter: 'Heat Transfer & Thermal Properties',
    description: 'Laws of thermodynamics, processes and calorimetry essentials.',
  },
]

let created = 0
let skipped = 0
for (const spec of SPECS) {
  const existing = await db.sheet.findFirst({ where: { fileName: spec.file.split('/').pop() }, select: { id: true, kind: true } })
  if (existing) {
    console.log(`skip (exists as ${existing.kind}): ${spec.title}`)
    skipped++
    continue
  }
  const bytes = new Uint8Array(readFileSync(spec.file))
  const row = await db.sheet.create({
    data: {
      title: spec.title,
      subject: spec.subject,
      chapter: spec.chapter,
      description: spec.description,
      kind: 'NOTE',
      fileName: spec.file.split('/').pop(),
      mimeType: 'application/pdf',
      sizeBytes: bytes.byteLength,
      data: bytes,
    },
    select: { id: true, title: true, kind: true, sizeBytes: true },
  })
  console.log(`created: "${row.title}" kind=${row.kind} ${(row.sizeBytes / 1024).toFixed(0)}KB`)
  created++
}

const byKind = await db.sheet.groupBy({ by: ['kind'], _count: true })
console.log(`\ndone — created ${created}, skipped ${skipped}`)
console.log('Sheets by kind now:', byKind.map((k) => `${k.kind}=${k._count}`).join(', '))

await db.$disconnect()
