import { afterEach, expect, it, vi } from 'vitest'
import { discardExamDraft, readExamDraft, remainingSeconds, saveExamDraft, type ExamDraft } from './exam-draft'

const now = 1_700_000_000_000
const scope = { programme: 'DCOMP', semester: 3 } as const
const q = { question: 'Which measurement uses bits per second?', options: ['Data rate', 'Distance'], answer: 0,
  explanation: 'Data rate measures bits over time.', subjectCode: 'R23CP2404', unitNumber: 1, lessonTitle: 'Signals' }
const draft: ExamDraft = { id: 'round-a', version: 1, scope, subject: 'semester', unit: 0,
  preset: 'marathon', questions: [q], startedAt: now, deadline: now + 120 * 60000, current: 0, answers: {0: 0} }

afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); vi.useRealTimers() })
it('restores one student’s exact question order and answers but isolates accounts and semesters', () => {
  expect(saveExamDraft('alice', draft)).toBe(true)
  expect(readExamDraft('alice', 'DCOMP', 3, now + 1000)).toEqual(draft)
  expect(readExamDraft('bob', 'DCOMP', 3, now)).toBeNull()
  expect(readExamDraft('alice', 'DCIOT', 3, now)).toBeNull()
  expect(readExamDraft('alice', 'DCOMP', 4, now)).toBeNull()
  expect(readExamDraft('alice', 'DCOMP', 3, now + 8 * 24 * 60 * 60000)).toBeNull()
})
it('does not reset the deadline and keeps expired answers available for review', () => {
  saveExamDraft('alice', draft)
  expect(remainingSeconds(draft.deadline, now + 7200001)).toBe(0)
  expect(readExamDraft('alice', 'DCOMP', 3, now + 7200001)?.answers).toEqual({0: 0})
  expect(remainingSeconds(draft.deadline, now + 7199000)).toBe(1)
})
it('rejects out-of-range choices, malformed state and mismatched unit questions', () => {
  expect(saveExamDraft('alice', { ...draft, current: 1 })).toBe(false)
  expect(saveExamDraft('alice', { ...draft, answers: {0: 3} })).toBe(false)
  expect(saveExamDraft('alice', { ...draft, unit: 3 })).toBe(false)
  localStorage.setItem(JSON.stringify(['lernio.timed-practice.v1', 'alice', 'DCOMP', 3]), '{oops')
  expect(readExamDraft('alice', 'DCOMP', 3, now)).toBeNull()
})
it('does not overwrite or discard a newer round from an older tab', () => {
  vi.useFakeTimers();vi.setSystemTime(now)
  const replacement = { ...draft, id: 'round-b' }
  expect(saveExamDraft('alice', replacement)).toBe(true)
  expect(saveExamDraft('alice', draft, true)).toBe(false)
  discardExamDraft('alice', 'DCOMP', 3, draft.id)
  expect(readExamDraft('alice', 'DCOMP', 3)?.id).toBe('round-b')
})
it('handles unavailable browser storage without throwing', () => {
  const blocked = () => { throw Error('blocked') }
  vi.stubGlobal('localStorage', { getItem: blocked, removeItem: blocked, setItem: blocked })
  expect(readExamDraft('alice', 'DCOMP', 3, now)).toBeNull()
  expect(saveExamDraft('alice', draft)).toBe(false)
})
