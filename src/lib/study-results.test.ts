import { afterEach, expect, it, vi } from 'vitest'
import { readResults, saveResult, type StudyResult } from './study-results'

const record: StudyResult = { code: 'CS201', name: 'Data Structures', score: 3, total: 5, mode: 'practice', date: 1 }

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

it('keeps the last 20 completed rounds, newest first and scoped to the student', () => {
  for (let date = 1; date <= 21; date++) expect(saveResult('one', { ...record, date })).toBe(true)
  expect(readResults('one')).toHaveLength(20)
  expect(readResults('one')[0].date).toBe(21)
  expect(readResults('two')).toEqual([])
  expect(saveResult('one', { ...record, score: 6 })).toBe(false)
  expect(readResults('one')[0].date).toBe(21)
})

it('keeps the score screen usable when the browser blocks storage', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => { throw new Error('blocked') },
    setItem: () => { throw new Error('blocked') },
  })
  expect(saveResult('one', record)).toBe(false)
  expect(readResults('one')).toEqual([])
})
