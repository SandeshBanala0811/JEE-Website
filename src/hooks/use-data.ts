'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  api,
  qk,
  fetchProfile,
  fetchMockTests,
  fetchFormulas,
  fetchCollections,
  fetchRevision,
  fetchPractice,
  fetchMistakes,
  fetchGoals,
  fetchSheets,
  uploadSheet,
  fetchPyqs,
  uploadPyq,
} from '@/lib/api-client'
import type { MockTest, Profile, Formula, FormulaCollection, RevisionChapter, RevisionLog, PracticeEntry, Mistake, Goal, Sheet, Pyq } from '@/lib/types'

/* ---------------- profile ---------------- */
export function useProfile() {
  return useQuery({ queryKey: qk.profile, queryFn: fetchProfile })
}
export function useUpdateProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: Partial<Profile>) => api<Profile>('/api/profile', { method: 'PATCH', body: JSON.stringify(patch) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.profile })
      toast.success('Profile updated')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

/* ---------------- mock tests ---------------- */
export function useMockTests() {
  return useQuery({ queryKey: qk.mockTests, queryFn: fetchMockTests })
}
export function useCreateMockTest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => api<MockTest>('/api/mock-tests', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.mockTests })
      toast.success('Mock test saved')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useUpdateMockTest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<MockTest>(`/api/mock-tests/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.mockTests })
      toast.success('Mock test updated')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useDeleteMockTest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api<{ ok: boolean }>(`/api/mock-tests/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.mockTests })
      toast.success('Mock test deleted')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

/* ---------------- formulas ---------------- */
export function useFormulas() {
  return useQuery({ queryKey: qk.formulas, queryFn: fetchFormulas, staleTime: 5 * 60_000 })
}
export function useFormulaState() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ formulaId, ...body }: { formulaId: string; bookmarked?: boolean; revised?: boolean }) =>
      api<{ bookmarked: boolean; revised: boolean }>('/api/formulas/state', { method: 'PATCH', body: JSON.stringify({ formulaId, ...body }) }),
    onMutate: async ({ formulaId, ...body }) => {
      await qc.cancelQueries({ queryKey: qk.formulas })
      const prev = qc.getQueryData<{ formulas: Formula[] }>(qk.formulas)
      if (prev) {
        qc.setQueryData<{ formulas: Formula[] }>(qk.formulas, {
          formulas: prev.formulas.map((f) =>
            f.id === formulaId
              ? {
                  ...f,
                  bookmarked: body.bookmarked ?? f.bookmarked,
                  revised: body.revised ?? f.revised,
                  revisedAt: body.revised ? new Date().toISOString() : body.revised === false ? null : f.revisedAt,
                }
              : f
          ),
        })
      }
      return { prev }
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.formulas, ctx.prev)
      toast.error('Could not update formula state')
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.formulas }),
  })
}

/* ---------------- collections ---------------- */
export function useCollections() {
  return useQuery({ queryKey: qk.collections, queryFn: fetchCollections })
}
export function useCreateCollection() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { name: string; description?: string }) =>
      api<FormulaCollection>('/api/collections', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.collections })
      toast.success('Collection created')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useUpdateCollection() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; name?: string; description?: string | null }) =>
      api<FormulaCollection>(`/api/collections/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.collections })
      toast.success('Collection updated')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useDeleteCollection() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api<{ ok: boolean }>(`/api/collections/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.collections })
      toast.success('Collection deleted')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useCollectionFormula() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ collectionId, formulaId, action }: { collectionId: string; formulaId: string; action: 'add' | 'remove' }) =>
      action === 'add'
        ? api<{ ok: boolean }>(`/api/collections/${collectionId}/formulas`, { method: 'POST', body: JSON.stringify({ formulaId }) })
        : api<{ ok: boolean }>(`/api/collections/${collectionId}/formulas?formulaId=${formulaId}`, { method: 'DELETE' }),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: qk.collections })
      toast.success(v.action === 'add' ? 'Added to collection' : 'Removed from collection')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

/* ---------------- revision ---------------- */
export function useRevision() {
  return useQuery({ queryKey: qk.revision, queryFn: fetchRevision })
}
export function useUpdateRevisionChapter() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<RevisionChapter>(`/api/revision/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onMutate: async ({ id, ...body }) => {
      await qc.cancelQueries({ queryKey: qk.revision })
      const prev = qc.getQueryData<{ chapters: RevisionChapter[]; logs: RevisionLog[] }>(qk.revision)
      if (prev) {
        qc.setQueryData(qk.revision, {
          ...prev,
          chapters: prev.chapters.map((c) => (c.id === id ? { ...c, ...(body as Partial<RevisionChapter>) } : c)),
        })
      }
      return { prev }
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.revision, ctx.prev)
      toast.error(e.message)
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: qk.revision })
      qc.invalidateQueries({ queryKey: qk.goals })
    },
  })
}
export function useAddRevisionLog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { subject: string; chapter: string; kind?: string; detail?: string }) =>
      api<RevisionLog>('/api/revision/log', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.revision })
      toast.success('Revision logged')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

/* ---------------- practice ---------------- */
export function usePractice() {
  return useQuery({ queryKey: qk.practice, queryFn: fetchPractice })
}
export function useCreatePractice() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => api<PracticeEntry>('/api/practice', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.practice })
      toast.success('Practice session logged')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useUpdatePractice() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<PracticeEntry>(`/api/practice/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.practice })
      toast.success('Practice entry updated')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useDeletePractice() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api<{ ok: boolean }>(`/api/practice/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.practice })
      toast.success('Practice entry deleted')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

/* ---------------- mistakes ---------------- */
export function useMistakes() {
  return useQuery({ queryKey: qk.mistakes, queryFn: fetchMistakes })
}
export function useCreateMistake() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => api<Mistake>('/api/mistakes', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.mistakes })
      toast.success('Mistake recorded')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useUpdateMistake() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<Mistake>(`/api/mistakes/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.mistakes })
      toast.success('Mistake updated')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useDeleteMistake() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api<{ ok: boolean }>(`/api/mistakes/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.mistakes })
      toast.success('Mistake deleted')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

/* ---------------- goals ---------------- */
export function useGoals() {
  return useQuery({ queryKey: qk.goals, queryFn: fetchGoals })
}
export function useCreateGoal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => api<Goal>('/api/goals', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.goals })
      toast.success('Goal created')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useUpdateGoal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<Goal>(`/api/goals/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.goals })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useDeleteGoal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api<{ ok: boolean }>(`/api/goals/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.goals })
      toast.success('Goal deleted')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

/* ---------------- sheets & notes ---------------- */
export function useSheets() {
  return useQuery({ queryKey: qk.sheets, queryFn: fetchSheets, staleTime: 60_000 })
}
export function useCreateSheet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: FormData | Record<string, unknown>) =>
      payload instanceof FormData
        ? uploadSheet<Sheet>(payload)
        : api<Sheet>('/api/sheets', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: qk.sheets })
      toast.success(created.kind === 'PDF' ? 'PDF uploaded' : 'Note saved')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useUpdateSheet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<Sheet>(`/api/sheets/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.sheets })
      toast.success('Sheet updated')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useDeleteSheet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api<{ ok: boolean }>(`/api/sheets/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.sheets })
      toast.success('Sheet deleted')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

/* ---------------- PYQs (previous year papers) ---------------- */
export function usePyqs() {
  return useQuery({ queryKey: qk.pyqs, queryFn: fetchPyqs, staleTime: 60_000 })
}
export function useCreatePyq() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: FormData) => uploadPyq<Pyq>(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.pyqs })
      toast.success('Paper uploaded')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useUpdatePyq() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<Pyq>(`/api/pyqs/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.pyqs })
      toast.success('Paper updated')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
export function useDeletePyq() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api<{ ok: boolean }>(`/api/pyqs/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.pyqs })
      toast.success('Paper deleted')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
