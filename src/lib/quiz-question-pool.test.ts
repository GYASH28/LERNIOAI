import { describe, expect, it } from 'vitest'
import { parseQuizCount, selectQuestions, uniqueQuestions, validQuestion } from './quiz-question-pool'

const q = { question: 'What is 2 + 2?', options: ['3', '4', '5', '6'], answer: 1, explanation: '2 + 2 = 4' }

describe('lesson quiz pool', () => {
  it('preserves the correct answer when options are randomized', () => {
    for (const random of [() => 0, () => 0.5, () => 0.99]) {
      const [result] = selectQuestions([q], 10, random)
      expect(result.options[result.answer]).toBe('4')
      expect(q.options).toEqual(['3', '4', '5', '6'])
    }
  })
  it('never pads a short pool with duplicate questions', () => {
    expect(selectQuestions([q], 70)).toHaveLength(1)
    expect(uniqueQuestions([q, { ...q, question: '  WHAT IS 2 + 2?  ' }])).toHaveLength(1)
  })
  it('rejects invalid answer indices and ambiguous options', () => {
    expect(validQuestion({ ...q, answer: -1 })).toBe(false)
    expect(validQuestion({ ...q, answer: 4 })).toBe(false)
    expect(validQuestion({ ...q, options: ['4', '4'] })).toBe(false)
    expect(validQuestion({ ...q, explanation: '' })).toBe(false)
  })
  it('bounds counts and safely handles invalid inputs', () => {
    expect(parseQuizCount('0')).toBe(1)
    expect(parseQuizCount('1000000')).toBe(100)
    expect(parseQuizCount('NaN')).toBe(10)
    expect(parseQuizCount('-3')).toBe(10)
  })
})
