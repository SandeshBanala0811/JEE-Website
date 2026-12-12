export const EXAM_NAMES = {
  MAIN: 'JEE Main', ADVANCED: 'JEE Advanced', BITSAT: 'BITSAT',
  EAMCET: 'EAMCET / EAPCET', CUSTOM: 'Custom exam',
} as const

export type ExamType = keyof typeof EXAM_NAMES
export type Section = { label: string; questions: number; correct: number; incorrect: number }
export type MockScoring = { bonus?: boolean; examName: string; marks: number; penalty: number; sections: Section[] }

const pcm = ['Physics', 'Chemistry', 'Mathematics']
export const examChoices = Object.entries(EXAM_NAMES) as [ExamType, string][]

export function examTypeOf(value: unknown): ExamType | undefined {
  return typeof value === 'string' && Object.hasOwn(EXAM_NAMES, value) ? value as ExamType : undefined
}

export function examPreset(type: ExamType): MockScoring {
  const labels = type === 'BITSAT' ? [...pcm, 'English Proficiency', 'Logical Reasoning'] : pcm
  const counts = type === 'BITSAT' ? [30, 30, 40, 10, 20] : type === 'EAMCET' ? [40, 40, 80] : [25, 25, 25]
  return {
    examName: type === 'CUSTOM' ? '' : EXAM_NAMES[type],
    marks: type === 'BITSAT' ? 3 : type === 'EAMCET' ? 1 : 4,
    penalty: type === 'EAMCET' ? 0 : 1,
    sections: labels.map((label, i) => ({ label, questions: counts[i], correct: 0, incorrect: 0 })),
  }
}

export const bitsatBonusSections: Section[] = [
  'Physics bonus', 'Chemistry bonus', 'Mathematics bonus', 'Logical Reasoning bonus',
].map((label) => ({ label, questions: 3, correct: 0, incorrect: 0 }))

export function sectionScore(section: Section, rules: MockScoring) {
  return Math.round((section.correct * rules.marks - section.incorrect * rules.penalty) * 100) / 100
}

export function scoreMock(rules: MockScoring) {
  const correct = rules.sections.reduce((sum, section) => sum + section.correct, 0)
  const incorrect = rules.sections.reduce((sum, section) => sum + section.incorrect, 0)
  const questions = rules.sections.reduce((sum, section) => sum + section.questions, 0)
  const scores = rules.sections.map((section) => sectionScore(section, rules))
  return {
    correct, incorrect, attempted: correct + incorrect, unattempted: questions - correct - incorrect,
    physics: (scores[0] ?? 0) + (rules.bonus ? scores[5] ?? 0 : 0),
    chemistry: (scores[1] ?? 0) + (rules.bonus ? scores[6] ?? 0 : 0),
    math: (scores[2] ?? 0) + (rules.bonus ? scores[7] ?? 0 : 0),
    total: Math.round(scores.reduce((sum, score) => sum + score, 0) * 100) / 100,
    maxTotal: Math.round(questions * rules.marks * 100) / 100,
  }
}

export function validateScoring(type: ExamType, input: unknown): MockScoring | null {
  if (type === 'MAIN' || type === 'ADVANCED' || !input || typeof input !== 'object') return null
  const value = input as Partial<MockScoring>
  const preset = examPreset(type)
  const hasBonus = type === 'BITSAT' && Array.isArray(value.sections) && value.sections.length === 9
  const presetSections = hasBonus ? [...preset.sections, ...bitsatBonusSections] : preset.sections
  const examName = type === 'CUSTOM' && typeof value.examName === 'string' ? value.examName.trim() : preset.examName
  const marks = type === 'CUSTOM' ? value.marks : preset.marks
  const penalty = type === 'CUSTOM' ? value.penalty : preset.penalty
  if (!examName || examName.length > 80 || typeof marks !== 'number' || typeof penalty !== 'number' ||
      !Number.isFinite(marks) || !Number.isFinite(penalty) || marks <= 0 || marks > 100 || penalty < 0 || penalty > 100 ||
      !Array.isArray(value.sections) || (type === 'CUSTOM' ? value.sections.length < 3 || value.sections.length > 10 : value.sections.length !== presetSections.length)) return null
  const sections: Section[] = []
  for (const [i, inputSection] of value.sections.entries()) {
    if (!inputSection || typeof inputSection !== 'object') return null
    const fixed = type === 'CUSTOM' ? undefined : presetSections[i]
    const label = fixed?.label ?? pcm[i] ?? (typeof inputSection.label === 'string' ? inputSection.label.trim() : '')
    const questions = fixed?.questions ?? inputSection.questions
    const { correct, incorrect } = inputSection
    if (!label || label.length > 80 || !Number.isSafeInteger(questions) || questions < 1 || questions > 1000 ||
        !Number.isSafeInteger(correct) || !Number.isSafeInteger(incorrect) || correct < 0 || incorrect < 0 ||
        correct + incorrect > questions || (hasBonus && i < 5 && correct + incorrect !== questions)) return null
    sections.push({ label, questions, correct, incorrect })
  }
  return { examName, marks, penalty, sections, ...(hasBonus ? { bonus: true } : {}) }
}

type MockMarks = { physics: number; chemistry: number; math: number; maxPerSubject: number; scoring?: MockScoring | null }
export function mockTotal(test: MockMarks) {
  return test.scoring ? scoreMock(test.scoring).total : test.physics + test.chemistry + test.math
}
export function mockMaximum(test: MockMarks) {
  return test.scoring ? scoreMock(test.scoring).maxTotal : test.maxPerSubject * 3
}
export function subjectMaximum(test: MockMarks, subject: 'physics' | 'chemistry' | 'math') {
  const index = subject === 'physics' ? 0 : subject === 'chemistry' ? 1 : 2
  return test.scoring ? (test.scoring.sections[index].questions + (test.scoring.bonus ? 3 : 0)) * test.scoring.marks : test.maxPerSubject
}
