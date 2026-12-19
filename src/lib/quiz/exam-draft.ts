import { z } from 'zod'

export const examPresets = ['quick', 'short', 'medium', 'long', 'full', 'marathon'] as const
export type ExamPreset = (typeof examPresets)[number]
export const examQuestionSchema = z.object({
  question: z.string().min(1).max(9000),
  options: z.array(z.string().min(1).max(2500)).min(2).max(12),
  answer: z.number().int().min(0),
  explanation: z.string().min(1).max(9000),
  subjectCode: z.string().regex(/^R23(?:CP|CI)\d{4}$/),
  unitNumber: z.number().int().min(1).max(30),
  lessonTitle: z.string().min(1).max(500),
}).refine(q => q.answer < q.options.length)
export const examQuestionsSchema = z.array(examQuestionSchema).min(1).max(100)
export type ExamQuestion = z.infer<typeof examQuestionSchema>

const scopeSchema = z.object({
  programme: z.enum(['DCOMP', 'DCIOT']),
  semester: z.number().int().min(1).max(6),
})
const draftSchema = z.object({
  version: z.literal(1),
  id: z.string().regex(/^[a-zA-Z0-9-]{1,64}$/),
  scope: scopeSchema,
  subject: z.string().regex(/^(semester|R23(?:CP|CI)\d{4})$/),
  unit: z.number().int().min(0).max(30),
  preset: z.enum(examPresets),
  startedAt: z.number().int().positive(),
  deadline: z.number().int().positive(),
  current: z.number().int().nonnegative(),
  answers: z.record(z.string(), z.number().int().nonnegative()),
  questions: examQuestionsSchema,
}).refine(item =>
  item.deadline > item.startedAt && item.deadline - item.startedAt <= 120 * 60000 &&
  item.current < item.questions.length &&
  item.questions.every(q =>
    (item.subject === 'semester' || q.subjectCode === item.subject) &&
    (!item.unit || q.unitNumber === item.unit),
  ) &&
  Object.entries(item.answers).every(([key, index]) =>
    /^(0|[1-9]\d?)$/.test(key) && index < (item.questions[Number(key)]?.options.length ?? 0),
  ),
)
export type ExamDraft = z.infer<typeof draftSchema>

const day = 24 * 60 * 60000
const key = (student: string, programme: string, semester: number) =>
  JSON.stringify(['lernio.timed-practice.v1', student, programme, semester])

export function remainingSeconds(deadline: number, now = Date.now()) {
  return Math.max(0, Math.ceil((deadline - now) / 1000))
}

export function readExamDraft(student: string, programme: string, semester: number, now = Date.now()): ExamDraft | null {
  try {
    const raw = localStorage.getItem(key(student, programme, semester))
    if (!raw || raw.length > 450000) return null
    const parsed = draftSchema.safeParse(JSON.parse(raw))
    if (!parsed.success) return null
    const { data } = parsed
    return data.scope.programme === programme && data.scope.semester === semester &&
      data.startedAt <= now + 60000 && now - data.startedAt <= 7 * day ? data : null
  } catch { return null }
}

export function saveExamDraft(student: string, draft: ExamDraft, requireCurrentId = false) {
  try {
    const data = draftSchema.parse(draft)
    const { programme, semester } = data.scope
    if (requireCurrentId && readExamDraft(student, programme, semester)?.id !== data.id) return false
    const raw = JSON.stringify(data)
    if (raw.length > 450000) return false
    localStorage.setItem(key(student, programme, semester), raw)
    return true
  } catch { return false }
}

export function discardExamDraft(student: string, programme: string, semester: number, id: string) {
  try {
    if (readExamDraft(student, programme, semester)?.id === id) {
      localStorage.removeItem(key(student, programme, semester))
    }
    return true
  } catch { return false }
}
