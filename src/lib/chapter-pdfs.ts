// Inventory of the PDF library split across the Sheets and Short Notes tabs.
// Seeded into the global `Sheet` table by scripts/seed/run-seed.ts and verified
// by scripts/verify-pdf-map.ts (file existence + canonical chapter names).
// kind 'PDF' (default) = Formula Sheets tab; kind 'NOTE' = Short Notes tab.
// Complete class booklets, verified against each PDF's printed index:
//   physics-booklet.pdf  (= PHY.pdf, 86pp)
//   chemistry-booklet.pdf (= CHem.pdf, 148pp)
//   maths-booklet.pdf    (= MATH.pdf, 51pp)

import type { Subject } from '@/lib/chapters'

export interface SheetFile {
  fileName: string
  title: string
  subject: Subject
  chapter: string | null // null = whole-subject booklet
  description: string | null
  kind?: 'PDF' | 'NOTE' // default 'PDF' (Formula Sheets); 'NOTE' = Short Notes
}

export const SHEET_FILES: SheetFile[] = [
  /* ---- Complete subject booklets (Gyaan Sutra) ---- */
  { fileName: 'physics-booklet.pdf', title: 'Physics Booklet — Gyaan Sutra', subject: 'PHYSICS', chapter: null, description: 'Complete class booklet covering every Physics chapter (86 pages).' },
  { fileName: 'chemistry-booklet.pdf', title: 'Chemistry Booklet — Gyaan Sutra', subject: 'CHEMISTRY', chapter: null, description: 'Complete class booklet covering every Chemistry chapter (148 pages).' },
  { fileName: 'maths-booklet.pdf', title: 'Maths Booklet — Gyaan Sutra', subject: 'MATHEMATICS', chapter: null, description: 'Complete class booklet covering every Maths chapter (51 pages).' },

  /* ---- Physics chapter sheets ---- */
  { fileName: 'units-dimensions.pdf', title: 'Units & Dimensions — Formula Sheet', subject: 'PHYSICS', chapter: 'Units, Dimensions & Measurement', description: null },
  { fileName: 'kinematics.pdf', title: 'Kinematics — Formula Sheet', subject: 'PHYSICS', chapter: 'Kinematics', description: null },
  { fileName: 'nlm-friction.pdf', title: 'Laws of Motion & Friction — Formula Sheet', subject: 'PHYSICS', chapter: 'Laws of Motion & Friction', description: null },
  { fileName: 'work-power-energy.pdf', title: 'Work, Power & Energy — Formula Sheet', subject: 'PHYSICS', chapter: 'Work, Power & Energy', description: null },
  { fileName: 'circular-motion.pdf', title: 'Circular Motion — Formula Sheet', subject: 'PHYSICS', chapter: 'Circular Motion', description: null },
  { fileName: 'centre-of-mass-collisions.pdf', title: 'Centre of Mass & Collisions — Formula Sheet', subject: 'PHYSICS', chapter: 'Centre of Mass & Collisions', description: null },
  { fileName: 'rotational-mechanics.pdf', title: 'Rotational Mechanics — Formula Sheet', subject: 'PHYSICS', chapter: 'Rotational Mechanics', description: null },
  { fileName: 'shm.pdf', title: 'Simple Harmonic Motion — Formula Sheet', subject: 'PHYSICS', chapter: 'Simple Harmonic Motion', description: null },
  { fileName: 'mechanical-properties.pdf', title: 'Mechanical Properties — Formula Sheet', subject: 'PHYSICS', chapter: 'Fluid Mechanics & Elasticity', description: null },
  { fileName: 'thermal-ktg.pdf', title: 'Thermal Physics & KTG — Formula Sheet', subject: 'PHYSICS', chapter: 'Thermodynamics & Kinetic Theory', description: 'Also spans Heat Transfer & Thermal Properties.' },
  { fileName: 'physics-thermodynamics.pdf', title: 'Thermodynamics — Short Notes', subject: 'PHYSICS', chapter: 'Heat Transfer & Thermal Properties', description: 'Spans thermal physics, KTG and heat transfer.' },

  /* ---- Chemistry chapter sheets ---- */
  { fileName: 'atomic-structure.pdf', title: 'Atomic Structure — Formula Sheet', subject: 'CHEMISTRY', chapter: 'Atomic Structure', description: null },
  { fileName: 'some-basic-concepts.pdf', title: 'Some Basic Concepts — Formula Sheet', subject: 'CHEMISTRY', chapter: 'Stoichiometry & Mole Concept', description: null },
  { fileName: 'gaseous-state.pdf', title: 'Gaseous State — Formula Sheet', subject: 'CHEMISTRY', chapter: 'Gaseous State', description: null },
  { fileName: 'thermodynamics-chemistry.pdf', title: 'Thermodynamics & Thermochemistry — Formula Sheet', subject: 'CHEMISTRY', chapter: 'Thermodynamics & Thermochemistry', description: null },
  { fileName: 'equilibrium.pdf', title: 'Equilibrium — Formula Sheet', subject: 'CHEMISTRY', chapter: 'Chemical Equilibrium', description: 'Covers both chemical and ionic equilibrium.' },
  { fileName: 'periodic-table.pdf', title: 'Periodic Table — Short Notes', subject: 'CHEMISTRY', chapter: 'Periodic Table & Periodicity', description: null },
  { fileName: 'chemical-bonding.pdf', title: 'Chemical Bonding — Short Notes', subject: 'CHEMISTRY', chapter: 'Chemical Bonding', description: null },
  { fileName: 'goc.pdf', title: 'GOC — Formula Sheet', subject: 'CHEMISTRY', chapter: 'GOC - Electronic Effects', description: null },
  { fileName: 'goc-electronic-effects.pdf', title: 'Electronic Effects — Short Notes', subject: 'CHEMISTRY', chapter: 'GOC - Electronic Effects', description: null, kind: 'NOTE' },
  { fileName: 'hydrocarbons.pdf', title: 'Hydrocarbons — Formula Sheet', subject: 'CHEMISTRY', chapter: 'Hydrocarbons', description: null },
]
