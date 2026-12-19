import { getSubjectNotes, type PracticeQuestion } from '@/lib/curriculum/lesson-notes-loader'

export interface BankQuestion extends PracticeQuestion {
  lessonTitle: string
  subjectCode: string
  unitNumber: number
}
const normalized = (s: string) => s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()

export function questionPool(codes: string[], unitNumber?: number): BankQuestion[] {
  const seen = new Set<string>()
  return codes.flatMap(subjectCode => getSubjectNotes(subjectCode)?.units.flatMap(unit => {
    if (unitNumber !== undefined && unit.number !== unitNumber) return []
    return unit.lessons.flatMap(lesson => (lesson.practiceQuestions ?? []).flatMap(q => {
      if (typeof q.question !== 'string' || !q.question.trim() ||
          !Array.isArray(q.options) || q.options.length < 2 ||
          q.options.some(option => typeof option !== 'string' || !option.trim() || /^option [a-z]$/i.test(option.trim())) ||
          new Set(q.options.map(normalized)).size !== q.options.length ||
          !Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length ||
          typeof q.explanation !== 'string' || !q.explanation.trim() ||
          /^refer to the theory section/i.test(q.explanation)) return []
      const key = normalized(q.question)
      if (seen.has(key)) return []
      seen.add(key)
      return [{ ...q, lessonTitle: lesson.title, subjectCode, unitNumber: unit.number }]
    }))
  }) ?? [])
}

export function questionCoverage(code: string) {
  return {
    quizCount: questionPool([code]).length,
    units: getSubjectNotes(code)?.units.map(unit => ({
      number: unit.number, title: unit.title, count: questionPool([code], unit.number).length,
    })) ?? [],
  }
}

export function shuffle<T>(values: T[], random = Math.random): T[] {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// Rotate subjects equally, and rotate units within each subject independently.
export function balancedQuestions(pool: BankQuestion[], count: number, random = Math.random) {
  const subjects = new Map<string, Map<number, BankQuestion[]>>()
  for (const q of shuffle(pool, random)) {
    if (!subjects.has(q.subjectCode)) subjects.set(q.subjectCode, new Map())
    const byUnit = subjects.get(q.subjectCode)!
    const queue = byUnit.get(q.unitNumber) ?? []
    queue.push(q)
    byUnit.set(q.unitNumber, queue)
  }
  const active = shuffle([...subjects.values()], random).map(units => shuffle([...units.values()], random))
  const selected: BankQuestion[] = []
  while (selected.length < count && active.length > 0) {
    const units = active.shift()!
    const questions = units.shift()!
    selected.push(questions.pop()!)
    if (questions.length) units.push(questions)
    if (units.length) active.push(units)
  }
  return selected.map(q => {
    const options = shuffle(q.options, random)
    return { ...q, options, answer: options.indexOf(q.options[q.answer]) }
  })
}
