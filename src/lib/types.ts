import type { ExamType, MockScoring } from '@/lib/mock-scoring'

// Serialized entity shapes as delivered by the API (JSON dates as ISO strings)

export interface MockTest {
  id: string
  name: string
  date: string
  examType: ExamType
  scoring?: MockScoring | null
  physics: number
  chemistry: number
  math: number
  maxPerSubject: number
  attempted: number
  correct: number
  incorrect: number
  unattempted: number
  timeTaken: number
  remarks?: string | null
  createdAt: string
}

export interface Profile {
  id: string
  name: string
  username: string
  role: 'USER' | 'ADMIN'
  examTarget: 'MAIN' | 'ADVANCED' | 'BOTH'
  examDateMain?: string | null
  examDateAdvanced?: string | null
  updatedAt?: string
}

export interface Formula {
  id: string
  subject: 'PHYSICS' | 'CHEMISTRY' | 'MATHEMATICS'
  chapter: string
  title: string
  latex: string
  notes?: string | null
  tags: string
  kind: 'formula' | 'constant' | 'reaction' | 'fact'
  sortOrder: number
  bookmarked: boolean
  revised: boolean
  revisedAt?: string | null
}

export interface FormulaCollection {
  id: string
  name: string
  description?: string | null
  createdAt: string
  items: { formulaId: string }[]
}

export interface RevisionChapter {
  id: string
  subject: 'PHYSICS' | 'CHEMISTRY' | 'MATHEMATICS'
  chapter: string
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'
  revisionCount: number
  lastRevisedAt?: string | null
  targetDate?: string | null
  formulaRevised: boolean
  notes?: string | null
}

export interface RevisionLog {
  id: string
  subject: string
  chapter: string
  kind: 'CHAPTER' | 'FORMULA' | 'TARGET'
  detail?: string | null
  date: string
}

export interface PracticeEntry {
  id: string
  date: string
  subject: 'PHYSICS' | 'CHEMISTRY' | 'MATHEMATICS'
  chapter: string
  topic?: string | null
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  examCategory: 'MAIN' | 'ADVANCED'
  attempted: number
  correct: number
  incorrect: number
  bookmarked: boolean
  questionRef?: string | null
  notes?: string | null
}

export interface Mistake {
  id: string
  date: string
  subject: 'PHYSICS' | 'CHEMISTRY' | 'MATHEMATICS'
  chapter: string
  questionRef?: string | null
  type: 'CONCEPTUAL' | 'CALCULATION' | 'SILLY' | 'TIME'
  description: string
  solution?: string | null
  source?: 'MOCK' | 'PRACTICE' | null
  status: 'OPEN' | 'RESOLVED'
  resolvedAt?: string | null
}

export interface Goal {
  id: string
  title: string
  category: 'DAILY' | 'WEEKLY' | 'CHAPTER' | 'MOCK' | 'REVISION' | 'OTHER'
  targetValue?: number | null
  currentValue: number
  unit?: string | null
  deadline?: string | null
  status: 'ACTIVE' | 'COMPLETED'
  createdAt: string
  completedAt?: string | null
}

export type SheetSubject = 'PHYSICS' | 'CHEMISTRY' | 'MATHEMATICS' | 'GENERAL'

export interface Sheet {
  id: string
  title: string
  subject: SheetSubject
  chapter?: string | null
  description?: string | null
  kind: 'PDF' | 'NOTE'
  fileName?: string | null
  sizeBytes: number
  noteContent?: string | null
  uploaderId?: string | null
  createdAt: string
  updatedAt: string
}

export type PyqExam = 'MAIN' | 'ADVANCED' | 'OTHER'

export interface Pyq {
  id: string
  title: string
  subject: SheetSubject
  year?: number | null
  exam: PyqExam
  description?: string | null
  fileName?: string | null
  mimeType: string
  sizeBytes: number
  sortOrder: number
  createdAt: string
  updatedAt: string
}
