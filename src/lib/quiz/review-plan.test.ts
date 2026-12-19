import { expect,it } from 'vitest'
import type { ExamQuestion } from './exam-draft'
import { missedUnitPlan } from './review-plan'

const q: ExamQuestion = { question:'Example', options:['A','B'], answer:0, explanation:'Reason', subjectCode:'R23CP2404', unitNumber:3, lessonTitle:'Sampling' }
it('groups wrong and skipped items without mixing subjects or repeating a unit', () => {
  const questions = [q, q, { ...q, subjectCode:'R23CP1402' }, { ...q, unitNumber:4 }]
  expect(missedUnitPlan(questions,{0:1,3:0})).toEqual([
    {subject:'R23CP2404',unit:3,incorrect:1,skipped:1},
    {subject:'R23CP1402',unit:3,incorrect:0,skipped:1},
  ])
})
