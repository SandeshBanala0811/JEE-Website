// Verify chapter-pdfs.ts: keys must match canonical chapters, URLs must exist on disk.
import { statSync } from 'node:fs'
import { CHAPTERS, SUBJECTS } from '../src/lib/chapters'

// Mirror of SHEETS in src/lib/chapter-pdfs.ts (kept in sync manually for the check)
const SHEETS: Record<string, Record<string, { url: string; label: string }[]>> = {
  PHYSICS: {
    'Units, Dimensions & Measurement': [{ url: '/pdfs/units-dimensions.pdf', label: 'Units & dimensions sheet' }],
    Kinematics: [{ url: '/pdfs/kinematics.pdf', label: 'Kinematics sheet' }],
    'Laws of Motion & Friction': [{ url: '/pdfs/nlm-friction.pdf', label: 'NLM & friction sheet' }],
    'Work, Power & Energy': [{ url: '/pdfs/work-power-energy.pdf', label: 'Work, power & energy sheet' }],
    'Circular Motion': [{ url: '/pdfs/circular-motion.pdf', label: 'Circular motion sheet' }],
    'Centre of Mass & Collisions': [{ url: '/pdfs/centre-of-mass-collisions.pdf', label: 'Centre of mass sheet' }],
    'Rotational Mechanics': [{ url: '/pdfs/rotational-mechanics.pdf', label: 'Rotational mechanics sheet' }],
    'Simple Harmonic Motion': [{ url: '/pdfs/shm.pdf', label: 'SHM sheet' }],
    'Fluid Mechanics & Elasticity': [{ url: '/pdfs/mechanical-properties.pdf', label: 'Mechanical properties sheet' }],
    'Thermodynamics & Kinetic Theory': [
      { url: '/pdfs/thermal-ktg.pdf', label: 'Thermal + KTG sheet' },
      { url: '/pdfs/physics-thermodynamics.pdf', label: 'Thermal physics sheet' },
    ],
    'Heat Transfer & Thermal Properties': [
      { url: '/pdfs/thermal-ktg.pdf', label: 'Thermal + KTG sheet' },
      { url: '/pdfs/physics-thermodynamics.pdf', label: 'Thermal physics sheet' },
    ],
  },
  CHEMISTRY: {
    'Atomic Structure': [{ url: '/pdfs/atomic-structure.pdf', label: 'Atomic structure sheet' }],
    'Stoichiometry & Mole Concept': [{ url: '/pdfs/some-basic-concepts.pdf', label: 'Some basic concepts sheet' }],
    'Gaseous State': [{ url: '/pdfs/gaseous-state.pdf', label: 'Gaseous state sheet' }],
    'Thermodynamics & Thermochemistry': [{ url: '/pdfs/thermodynamics-chemistry.pdf', label: 'Thermodynamics sheet' }],
    'Chemical Equilibrium': [{ url: '/pdfs/equilibrium.pdf', label: 'Equilibrium sheet' }],
    'Ionic Equilibrium': [{ url: '/pdfs/equilibrium.pdf', label: 'Equilibrium sheet' }],
    'Periodic Table & Periodicity': [{ url: '/pdfs/periodic-table.pdf', label: 'Periodic table short notes' }],
    'Chemical Bonding': [{ url: '/pdfs/chemical-bonding.pdf', label: 'Chemical bonding short notes' }],
    'GOC - Electronic Effects': [
      { url: '/pdfs/goc.pdf', label: 'GOC formula sheet' },
      { url: '/pdfs/goc-electronic-effects.pdf', label: 'Electronic effects short notes' },
    ],
    Hydrocarbons: [{ url: '/pdfs/hydrocarbons.pdf', label: 'Hydrocarbons sheet' }],
  },
  MATHEMATICS: {},
}

let errors = 0
const root = '/home/z/my-project/public'
for (const subject of SUBJECTS) {
  const valid = new Set(CHAPTERS[subject])
  const map = SHEETS[subject] ?? {}
  for (const [chapter, sheets] of Object.entries(map)) {
    if (!valid.has(chapter)) {
      errors++
      console.log(`BAD KEY [${subject}] "${chapter}" not in canonical chapters`)
    }
    for (const s of sheets) {
      try {
        statSync(root + s.url)
      } catch {
        errors++
        console.log(`MISSING FILE [${subject}] ${chapter} -> ${s.url}`)
      }
    }
  }
  // booklet URLs exist?
  for (const url of ['/pdfs/physics-booklet.pdf', '/pdfs/chemistry-booklet.pdf', '/pdfs/maths-booklet.pdf']) {
    try {
      statSync(root + url)
    } catch {
      errors++
      console.log(`MISSING BOOKLET ${url}`)
    }
  }
}

const covered = Object.values(SHEETS).flatMap((m) => Object.keys(m))
console.log(`\nChapters with dedicated sheets: ${covered.length}`)
console.log(`Unique PDFs referenced (sheets): ${new Set(Object.values(SHEETS).flatMap((m) => Object.values(m).flat().map((s) => s.url))).size}`)
console.log(errors === 0 ? 'ALL CHECKS PASSED' : `${errors} ERRORS FOUND`)
process.exit(errors === 0 ? 0 : 1)
