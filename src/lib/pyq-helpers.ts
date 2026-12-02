// Shared constants + validators for the PYQ API routes.

export const PYQ_SUBJECTS = ['PHYSICS', 'CHEMISTRY', 'MATHEMATICS', 'GENERAL']
export const PYQ_EXAMS = ['MAIN', 'ADVANCED', 'OTHER']
export const MAX_PDF_BYTES = 50 * 1024 * 1024 // 50 MB

export const PYQ_SELECT = {
  id: true,
  title: true,
  subject: true,
  year: true,
  exam: true,
  description: true,
  fileName: true,
  mimeType: true,
  sizeBytes: true,
  uploaderId: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
} as const

export function normalizeSubject(v: unknown, fallback = 'GENERAL'): string {
  return typeof v === 'string' && PYQ_SUBJECTS.includes(v) ? v : fallback
}

export function normalizeExam(v: unknown, fallback = 'MAIN'): string {
  return typeof v === 'string' && PYQ_EXAMS.includes(v) ? v : fallback
}

export function normalizeYear(v: unknown): number | null {
  const n = typeof v === 'string' ? Number.parseInt(v, 10) : typeof v === 'number' ? Math.round(v) : Number.NaN
  if (!Number.isFinite(n)) return null
  // JEE began in 2002 (as AIEEE) — accept anything plausible
  if (n < 1990 || n > 2100) return null
  return n
}
