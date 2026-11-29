import type { MockTest, Profile, Formula, FormulaCollection, RevisionChapter, RevisionLog, PracticeEntry, Mistake, Goal, Sheet, Pyq } from '@/lib/types'

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || 'Request failed. Please try again.')
  }
  return data as T
}

export const qk = {
  profile: ['profile'] as const,
  mockTests: ['mock-tests'] as const,
  formulas: ['formulas'] as const,
  collections: ['collections'] as const,
  revision: ['revision'] as const,
  practice: ['practice'] as const,
  mistakes: ['mistakes'] as const,
  goals: ['goals'] as const,
  sheets: ['sheets'] as const,
  pyqs: ['pyqs'] as const,
}

export const fetchProfile = () => api<Profile>('/api/profile')
export const fetchMockTests = () => api<MockTest[]>('/api/mock-tests')
export const fetchFormulas = () => api<{ formulas: Formula[] }>('/api/formulas')
export const fetchCollections = () => api<FormulaCollection[]>('/api/collections')
export const fetchRevision = () => api<{ chapters: RevisionChapter[]; logs: RevisionLog[] }>('/api/revision')
export const fetchPractice = () => api<PracticeEntry[]>('/api/practice')
export const fetchMistakes = () => api<Mistake[]>('/api/mistakes')
export const fetchGoals = () => api<Goal[]>('/api/goals')
export const fetchSheets = () => api<{ sheets: Sheet[] }>('/api/sheets')
export const fetchPyqs = () => api<{ pyqs: Pyq[] }>('/api/pyqs')

/** Multipart upload for PDF sheets — must NOT set a JSON Content-Type header. */
export async function uploadSheet<T>(form: FormData): Promise<T> {
  const res = await fetch('/api/sheets', { method: 'POST', body: form })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || 'Upload failed. Please try again.')
  }
  return data as T
}

/** Multipart upload for PYQ papers — must NOT set a JSON Content-Type header. */
export async function uploadPyq<T>(form: FormData): Promise<T> {
  const res = await fetch('/api/pyqs', { method: 'POST', body: form })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || 'Upload failed. Please try again.')
  }
  return data as T
}
