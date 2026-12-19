import { z } from 'zod'

const common = {
  name: z.string().max(200),
  score: z.number().int().nonnegative(),
  total: z.number().int().positive(),
  date: z.number().int().positive().max(8640000000000000),
  runId: z.string().min(1).max(64).optional(),
}

const resultSchema = z.union([
  z.object({
    ...common,
    mode: z.enum(['practice', 'exams']),
    code: z.string().min(1).max(40),
    scope: z.literal('subject').optional(),
  }),
  z.object({
    ...common,
    mode: z.literal('exams'),
    scope: z.literal('semester'),
    programme: z.enum(['DCOMP', 'DCIOT']),
    semester: z.number().int().min(1).max(6),
    runId: z.string().min(1).max(64),
  }),
]).refine(item => item.score <= item.total)

export type StudyResult = z.infer<typeof resultSchema>
const key = (student: string) => 'lernio:study-results:v1:' + student

export function readResults(student: string): StudyResult[] {
  try {
    const value = JSON.parse(localStorage.getItem(key(student)) ?? '[]')
    return z.array(resultSchema).max(20).parse(value)
  } catch {
    return []
  }
}

export function saveResult(student: string, result: StudyResult) {
  try {
    const entry = resultSchema.parse(result)
    const current = readResults(student)
    if (entry.runId && current.some(item => item.mode === entry.mode && item.runId === entry.runId)) return true
    const next = [entry, ...current].slice(0, 20)
    localStorage.setItem(key(student), JSON.stringify(next))
    return true
  } catch {
    return false
  }
}

export function studyResultHref(result: StudyResult) {
  if (result.scope === 'semester') {
    const params = new URLSearchParams({ programme: result.programme, semester: String(result.semester) })
    return '/exams?' + params + '#semester-mix'
  }
  return '/' + result.mode + '?subject=' + encodeURIComponent(result.code)
}
