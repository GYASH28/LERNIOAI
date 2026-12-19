import { expect, it } from 'vitest'
import { completedScoreTrend } from './score-trend'

it('does not turn unfinished or invalid attempts into fake zero results', () => {
  expect(completedScoreTrend([
    { status:'in_progress', score:0, maxScore:0, completedAt:null },
    { status:'submitted', score:4, maxScore:5, completedAt:'2026-12-16' },
    { status:'locked', score:0, maxScore:4, completedAt:'2026-12-15' },
    { status:'submitted', score:10, maxScore:5, completedAt:'2026-12-14' },
    { status:'submitted', score:0, maxScore:0, completedAt:'2026-12-13' },
  ])).toEqual([{name:'Q1',score:0},{name:'Q2',score:80}])
})
