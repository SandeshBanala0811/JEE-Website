// Validate every formula renders with KaTeX + mhchem
import katex from 'katex'
import 'katex/contrib/mhchem'
import { physicsA } from './physics-a'
import { physicsB } from './physics-b'
import { physicsBooklet } from './physics-booklet'
import { chemistryA } from './chemistry-a'
import { chemistryB } from './chemistry-b'
import { chemistryBooklet } from './chemistry-booklet'
import { mathA } from './math-a'
import { mathB } from './math-b'
import { mathBooklet } from './math-booklet'
import type { FormulaSeed } from './types'

const sets: [string, FormulaSeed[]][] = [
  ['PHYSICS', [...physicsA, ...physicsB, ...physicsBooklet]],
  ['CHEMISTRY', [...chemistryA, ...chemistryB, ...chemistryBooklet]],
  ['MATHEMATICS', [...mathA, ...mathB, ...mathBooklet]],
]

let failures = 0
let total = 0
for (const [subject, list] of sets) {
  const chapters = new Set(list.map((f) => f.chapter))
  for (const f of list) {
    total++
    try {
      katex.renderToString(f.latex, {
        displayMode: true,
        throwOnError: true,
        trust: true,
        strict: false,
      })
    } catch (e) {
      failures++
      console.log(`RENDER FAIL [${subject}] ${f.chapter} :: ${f.title}`)
      console.log('   ', (e as Error).message.slice(0, 160))
      console.log('    latex:', f.latex.slice(0, 120))
    }
    if (f.latex.includes('`') || f.latex.includes('${')) {
      failures++
      console.log(`TEMPLATE ISSUE [${subject}] ${f.chapter} :: ${f.title}`)
    }
    if (/[\u00b0\u00d7\u00c5\u03bc\u2192\u2264\u2265\u00b1]/.test(f.latex)) {
      failures++
      console.log(`UNICODE IN LATEX [${subject}] ${f.chapter} :: ${f.title}`)
    }
  }
  console.log(`${subject}: ${list.length} entries, ${chapters.size} chapters`)
}
console.log(failures === 0 ? `ALL ${total} FORMULAS RENDER OK` : `${failures} FAILURES`)
process.exit(failures === 0 ? 0 : 1)
