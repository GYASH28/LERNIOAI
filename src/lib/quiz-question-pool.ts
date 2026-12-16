export interface PracticeQuestion {
  question: string
  options: string[]
  answer: number
  explanation: string
  lessonTitle?: string
}

export function validQuestion(value: unknown): value is PracticeQuestion {
  if (!value || typeof value !== 'object') return false
  const q = value as Partial<PracticeQuestion>
  return typeof q.question === 'string' && q.question.trim().length > 0 &&
    Array.isArray(q.options) && q.options.length >= 2 &&
    q.options.every(o => typeof o === 'string' && o.trim().length > 0) &&
    new Set(q.options.map(o => o.trim().toLowerCase())).size === q.options.length &&
    typeof q.answer === 'number' && Number.isInteger(q.answer) &&
    q.answer >= 0 && q.answer < q.options.length &&
    typeof q.explanation === 'string' && q.explanation.trim().length > 0
}

export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function uniqueQuestions(values: readonly unknown[]): PracticeQuestion[] {
  const seen = new Set<string>()
  return values.filter((value): value is PracticeQuestion => {
    if (!validQuestion(value)) return false
    const key = value.question.trim().toLowerCase().replace(/\s+/g, ' ')
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function selectQuestions(pool: readonly PracticeQuestion[], count: number, random = Math.random): PracticeQuestion[] {
  return shuffle(pool, random).slice(0, count).map(q => {
    const options = shuffle(q.options, random)
    return { ...q, options, answer: options.indexOf(q.options[q.answer]) }
  })
}

export function parseQuizCount(raw: string | null): number {
  if (raw === null || !/^\d+$/.test(raw)) return 10
  return Math.max(1, Math.min(100, Number(raw)))
}
