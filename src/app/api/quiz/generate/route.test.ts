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
      const acceptableAnswers = new Map<string, Set<string>>()
      const key = (text: string) => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
      for (const candidate of pool) {
        if (!candidate?.question?.trim() || !candidate?.explanation?.trim() ||
            candidate.options?.some(option => /^option [a-z]$/i.test(option.trim())) ||
            /^refer to the theory section/i.test(candidate.explanation)) continue
        const answer = candidate.options?.[candidate.answer]
        if (!answer) continue
        const prompt = key(candidate.question)
        const options = acceptableAnswers.get(prompt) ?? new Set<string>()
        options.add(answer)
        acceptableAnswers.set(prompt, options)
      }
      const result = await quiz('subject='+subject.subjectCode+'&preset=marathon')
      expect(result.status, subject.subjectCode).toBe(200)
      const {questions, totalAvailable}: {questions: PracticeQuestion[]; totalAvailable: number} = await result.json()
      expect(totalAvailable, subject.subjectCode).toBeLessThanOrEqual(acceptableAnswers.size)
      expect(questions.length,subject.subjectCode).toBe(Math.min(70,totalAvailable))
      expect(new Set(questions.map(q => key(q.question))).size).toBe(questions.length)
      for (const q of questions) {
        expect(q.options[q.answer]).toBeDefined()
        expect(acceptableAnswers.get(key(q.question))?.has(q.options[q.answer])).toBe(true)
      }
    }
  })
  it('excludes known draft questions with placeholder options from the live pool', async () => {
    const result = await quiz('subject=R23CP2408&preset=marathon')
    const {questions, totalAvailable}: {questions: PracticeQuestion[]; totalAvailable: number} = await result.json()
    expect(result.status).toBe(200)
    expect(totalAvailable).toBe(14)
    expect(questions.some(q => q.question === 'What is a computer network? List its advantages.')).toBe(false)
  })
  it('rejects unavailable courses and malformed lengths', async () => {
    expect((await quiz('subject=missing')).status).toBe(404)
    expect((await quiz('subject=R23CP2402&count=-1')).status).toBe(400)
  })
})
