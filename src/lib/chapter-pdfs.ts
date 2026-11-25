// Chapter → PDF mapping for the Formula Hub reader.
// Every chapter opens at least its subject booklet (deep-linked to the chapter's
// start page); chapters with dedicated uploaded sheets list those first.
// Dedicated chapter sheets (user-uploaded, one file per chapter) also live in
// public/pdfs/*.pdf — physics-thermodynamics.pdf spans both thermal chapters.
// Booklet page numbers verified against each PDF's printed index:
//   PHY.pdf  (86pp): PDF page = printed page        | physics-booklet.pdf
//   CHem.pdf (148pp): PDF page = printed page + 1   | chemistry-booklet.pdf
//   MATH.pdf (51pp): PDF page = printed page        | maths-booklet.pdf

import type { Subject } from '@/lib/chapters'

export interface ChapterPdf {
  url: string
  label: string
  page?: number
  kind: 'sheet' | 'booklet'
}

const SHEETS = {
  PHYSICS: {
    'Units, Dimensions & Measurement': [{ url: '/pdfs/units-dimensions.pdf', label: 'Units & dimensions sheet' }],
    'Kinematics': [{ url: '/pdfs/kinematics.pdf', label: 'Kinematics sheet' }],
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
    'Hydrocarbons': [{ url: '/pdfs/hydrocarbons.pdf', label: 'Hydrocarbons sheet' }],
  },
  MATHEMATICS: {},
} as const

const BOOKLET: Record<Subject, { url: string; label: string; pages: Record<string, number> }> = {
  PHYSICS: {
    url: '/pdfs/physics-booklet.pdf',
    label: 'Gyaan Sutra booklet',
    pages: {
      'Units, Dimensions & Measurement': 2,
      'Kinematics': 3,
      'Vectors & Basic Maths': 5,
      'Laws of Motion & Friction': 7,
      'Work, Power & Energy': 10,
      'Circular Motion': 11,
      'Centre of Mass & Collisions': 14,
      'Rotational Mechanics': 18,
      'Simple Harmonic Motion': 26,
      'Thermodynamics & Kinetic Theory': 31,
      'Heat Transfer & Thermal Properties': 36,
      'Waves & Sound': 29,
      'Electrostatics': 37,
      'Current Electricity': 41,
      'Capacitance': 47,
      'Alternating Current': 52,
      'Magnetic Effects of Current': 54,
      'Electromagnetic Induction': 56,
      'Ray Optics & Optical Instruments': 59,
      'Modern Physics': 67,
      'Wave Optics': 70,
      'Gravitation': 73,
      'Fluid Mechanics & Elasticity': 75,
      'Electromagnetic Waves': 79,
      'Semiconductors & Devices': 84,
    },
  },
  CHEMISTRY: {
    url: '/pdfs/chemistry-booklet.pdf',
    label: 'Gyaan Sutra booklet',
    pages: {
      'Atomic Structure': 2,
      'Stoichiometry & Mole Concept': 3,
      'Gaseous State': 7,
      'Thermodynamics & Thermochemistry': 9,
      'Chemical Equilibrium': 13,
      'Ionic Equilibrium': 16,
      'Electrochemistry': 19,
      'Solutions & Colligative Properties': 23,
      'Solid State': 28,
      'Chemical Kinetics & Radioactivity': 31,
      'Periodic Table & Periodicity': 35,
      'Chemical Bonding': 43,
      'Coordination Compounds': 54,
      'Metallurgy': 67,
      's-Block Elements': 74,
      'p-Block Elements': 78,
      'd & f-Block Elements': 96,
      'Salt Analysis': 102,
      'IUPAC Nomenclature': 110,
      'Isomerism': 115,
      'GOC - Electronic Effects': 120,
      'Hydrocarbons': 127,
      'Alkyl Halides & Grignard Reagent': 128,
      'Alcohols, Phenols & Ethers': 128,
      'Aldehydes & Ketones': 136,
      'Carboxylic Acids & Derivatives': 140,
      'Aromatic Compounds': 142,
      'Biomolecules & Polymers': 146,
      'Amines': 119,
      'Practical Organic Chemistry': 119,
    },
  },
  MATHEMATICS: {
    url: '/pdfs/maths-booklet.pdf',
    label: 'Gyaan Sutra booklet',
    pages: {
      'Straight Lines': 2,
      'Circles': 4,
      'Parabola': 5,
      'Ellipse': 5,
      'Hyperbola': 6,
      'Limits & Continuity': 8,
      'Differentiation': 9,
      'Application of Derivatives': 11,
      'Indefinite Integration': 14,
      'Definite Integration': 17,
      'Trigonometric Ratios & Identities': 19,
      'Trigonometric Equations': 21,
      'Quadratic Equations': 22,
      'Sequence & Series': 24,
      'Binomial Theorem': 26,
      'Permutations & Combinations': 28,
      'Probability': 29,
      'Complex Numbers': 31,
      'Vectors': 32,
      '3D Geometry': 35,
      'Inverse Trigonometric Functions': 44,
      'Statistics': 47,
      'Mathematical Reasoning': 49,
      'Sets, Relations & Functions': 50,
    },
  },
}

/** All openable PDFs for a chapter — dedicated sheets first, then the subject booklet. */
export function chapterPdfs(subject: Subject, chapter: string): ChapterPdf[] {
  const sheets = ((SHEETS[subject] as Record<string, { url: string; label: string }[]>) ?? {})[chapter] ?? []
  const booklet = BOOKLET[subject]
  const page = booklet.pages[chapter]
  return [
    ...sheets.map((s) => ({ ...s, kind: 'sheet' as const })),
    { url: booklet.url, label: booklet.label, page, kind: 'booklet' as const },
  ]
}

/** True when the chapter has at least one dedicated (non-booklet) sheet. */
export function hasDedicatedSheet(subject: Subject, chapter: string): boolean {
  return chapterPdfs(subject, chapter).some((p) => p.kind === 'sheet')
}
