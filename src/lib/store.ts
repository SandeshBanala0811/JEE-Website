'use client'

import { create } from 'zustand'

export type ViewId =
  | 'dashboard'
  | 'analytics'
  | 'formulas'
  | 'sheets'
  | 'notes'
  | 'pyqs'
  | 'mock-tests'
  | 'practice'
  | 'mistakes'
  | 'revision'
  | 'goals'
  | 'settings'

export const VIEW_TITLES: Record<ViewId, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Your preparation at a glance' },
  analytics: { title: 'Performance Analytics', subtitle: 'Deep-dive into every mock and subject' },
  formulas: { title: 'Formula Hub', subtitle: 'Search, bookmark and revise every formula' },
  sheets: { title: 'Sheets', subtitle: 'Formula sheets, booklets and PDF resources' },
  notes: { title: 'Short Notes', subtitle: 'Quick revision notes — PDFs and written notes' },
  pyqs: { title: 'PYQs', subtitle: 'Previous year question papers — open or download anytime' },
  'mock-tests': { title: 'Mock Test Tracker', subtitle: 'Record and review every attempt' },
  practice: { title: 'Question Practice', subtitle: 'Log sessions and track chapter-wise progress' },
  mistakes: { title: 'Mistake Book', subtitle: 'Every slip-up, analysed and resolved' },
  revision: { title: 'Revision Tracker', subtitle: 'Chapter and formula revision cycles' },
  goals: { title: 'Goals & Planning', subtitle: 'Targets that keep you honest' },
  settings: { title: 'Settings & Data', subtitle: 'Profile, backup and account preferences' },
}

export type DialogAction = 'add-mock' | 'add-practice' | 'add-mistake' | 'add-goal' | null

interface UiState {
  collapsed: boolean
  toggleCollapsed: () => void
  setCollapsed: (v: boolean) => void
  paletteOpen: boolean
  setPaletteOpen: (v: boolean) => void
  dialogRequest: { view: ViewId; action: Exclude<DialogAction, null>; ts: number } | null
  requestDialog: (view: ViewId, action: Exclude<DialogAction, null>) => void
  clearDialogRequest: () => void
}

export const useUiStore = create<UiState>((set) => ({
  collapsed: false,
  toggleCollapsed: () => set((s) => ({ collapsed: !s.collapsed })),
  setCollapsed: (v) => set({ collapsed: v }),
  paletteOpen: false,
  setPaletteOpen: (v) => set({ paletteOpen: v }),
  dialogRequest: null,
  requestDialog: (view, action) => set({ dialogRequest: { view, action, ts: Date.now() } }),
  clearDialogRequest: () => set({ dialogRequest: null }),
}))
