import { z } from 'zod'

const resultSchema = z.object({
  mode: z.enum(['practice', 'exams']),
  code: z.string().min(1).max(40),
  name: z.string().max(200),
  score: z.number().int().nonnegative(),
  total: z.number().int().positive(),
  date: z.number().int().positive().max(8640000000000000),
}).refine(item => item.score <= item.total)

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
    const next = [resultSchema.parse(result), ...readResults(student)].slice(0, 20)
    localStorage.setItem(key(student), JSON.stringify(next))
    return true
  } catch {
    return false
  }
}
