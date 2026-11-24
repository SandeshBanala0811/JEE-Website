/**
 * Fix-up: decode literal \uXXXX escape sequences that ended up inside stored
 * formula latex/notes (Bun transpiles non-ASCII chars in String.raw templates
 * into escapes, which String.raw then keeps literally).
 */
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

const decode = (s: string) =>
  s
    .replace(/\\u\{?([0-9A-Fa-f]{4})\}?/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\U0001F/g, '')

async function main() {
  const formulas = await db.formula.findMany()
  let fixed = 0
  for (const f of formulas) {
    const latex = decode(f.latex)
    const notes = f.notes ? decode(f.notes) : f.notes
    if (latex !== f.latex || notes !== f.notes) {
      await db.formula.update({ where: { id: f.id }, data: { latex, notes } })
      fixed++
    }
  }
  console.log(`checked ${formulas.length} formulas, fixed ${fixed}`)
  const sample = await db.formula.findFirst({ where: { title: { contains: 'Bohr radius' } } })
  console.log('sample:', sample?.latex)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
