import { describe, expect, it } from 'vitest'
import { balancedQuestions, questionCoverage, questionPool } from './pool'
import { programmeTerms } from '@/lib/curriculum/programme-courses'
describe('bank-backed quiz selection', () => {
  it('only uses explained questions for the selected exact unit', () => {
    const coverage = questionCoverage('R23CI2606')
    const eligible = questionPool(['R23CI2606'], 5)
    expect(eligible.length).toBe(coverage.units.find(u => u.number === 5)?.count)
    expect(eligible.length).toBeGreaterThan(0)
    expect(eligible.every(q => q.unitNumber === 5 && q.explanation && q.options[q.answer])).toBe(true)
  })
  it('serves 70 unique explained questions and spreads early questions across courses', () => {
    const term = programmeTerms().find(t => t.programmeCode === 'DCIOT' && t.semesterNumber === 4)!
    const bank = questionPool(term.subjects.map(s => s.officialSubjectCode))
    const result = balancedQuestions(bank, 70, () => .51)
    expect(result).toHaveLength(70)
    expect(new Set(result.map(q => q.question)).size).toBe(70)
    expect(new Set(result.slice(0, 4).map(q => q.subjectCode)).size).toBeGreaterThan(2)
    for (const q of result) expect(q.options[q.answer]).toBe(bank.find(item => item.question === q.question)!.options[bank.find(item => item.question === q.question)!.answer])
  })
})
