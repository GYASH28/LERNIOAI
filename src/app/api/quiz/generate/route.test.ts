import { describe, expect, it } from 'vitest'
import { NextRequest } from 'next/server'
import { existsSync } from 'node:fs'
import { getAvailableSubjectNotes, type PracticeQuestion } from '@/lib/curriculum/lesson-notes-loader'
import { ALL_PDFS, guideFor } from '@/lib/curriculum/guides'
import { GET } from './route'

const quiz = (params: string) => GET(new NextRequest('http://localhost/api/quiz/generate?' + params))

describe('student library integrity', () => {
  it('resolves every catalog PDF to a real file', () => {
    for (const guide of ALL_PDFS) {
      expect(existsSync('public' + guideFor(guide.code)), guide.code).toBe(true)
    }
    expect(guideFor('unknown')).toBeUndefined()
  })
  it('maintains correct answers without repeating prompts across all note subjects', async () => {
    const subjects = getAvailableSubjectNotes()
    expect(subjects.length).toBeGreaterThan(0)
    for (const subject of subjects) {
      const pool = subject.units.flatMap(unit => unit.lessons.flatMap(l => l.practiceQuestions))
      const answers = new Map(pool.map(q => [q.question.trim(), q.options[q.answer]]))
      const result = await quiz('subject='+subject.subjectCode+'&preset=marathon')
      const {questions}: {questions: PracticeQuestion[]} = await result.json()
      expect(questions.length,subject.subjectCode).toEqual(Math.min(70,answers.size))
      expect(new Set(questions.map(q => q.question.trim())).size).toBe(questions.length)
      for (const q of questions) {
        expect(q.options[q.answer]).toBeDefined()
        expect(q.options[q.answer]).toEqual(answers.get(q.question.trim()))
      }
    }
  })
  it('rejects unavailable courses and malformed lengths', async () => {
    expect((await quiz('subject=missing')).status).toBe(404)
    expect((await quiz('subject=R23CP2402&count=-1')).status).toBe(400)
  })
})
