import type { ExamQuestion } from './exam-draft'

export function missedUnitPlan(questions: readonly ExamQuestion[], answers: Readonly<Record<number, number>>) {
  const units = new Map<string, { subject: string; unit: number; incorrect: number; skipped: number }>()
  questions.forEach((question, i) => {
    if (answers[i] === question.answer) return
    const key = question.subjectCode + ':' + question.unitNumber
    const entry = units.get(key) ?? { subject: question.subjectCode, unit: question.unitNumber, incorrect: 0, skipped: 0 }
    if (answers[i] === undefined) entry.skipped++
    else entry.incorrect++
    units.set(key, entry)
  })
  return [...units.values()].sort((a, b) => b.incorrect - a.incorrect || b.skipped - a.skipped ||
    a.subject.localeCompare(b.subject) || a.unit - b.unit).slice(0, 5)
}
