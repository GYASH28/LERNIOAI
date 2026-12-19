import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { guideFor } from './guides'
import { getSubjectNotes } from './lesson-notes-loader'
import { coursePlacement, programmeTerms } from './programme-courses'
import { workedExampleFor } from '@/components/learning/worked-examples'

const terms = programmeTerms().filter(term => term.semesterNumber === 4)

describe('CWIT R23 semester 4 Materials', () => {
  it('covers seven courses per programme', () => {
    expect(terms.map(term => [term.programmeCode, term.subjects.length])).toEqual([
      ['DCOMP', 7], ['DCIOT', 7],
    ])
  })

  it.each(terms.flatMap(term => term.subjects.map(subject => ({
    code: subject.officialSubjectCode, credits: subject.credits,
  }))))('$code has six lesson units, explained practice, a PDF and one clip per unit', ({ code, credits }) => {
    const notes = getSubjectNotes(code)
    expect(coursePlacement(code)).toEqual({ semester: 4, credits })
    expect(notes?.semester).toBe(4)
    expect(notes?.units.map(unit => unit.number)).toEqual([1, 2, 3, 4, 5, 6])
    const guide = guideFor(code)
    expect(guide).toBeTruthy()
    expect(readFileSync('public' + guide).subarray(0, 5).toString()).toBe('%PDF-')
    for (const unit of notes?.units ?? []) {
      expect(unit.lessons.length).toBeGreaterThan(0)
      expect(unit.lessons.some(lesson => {
        const clip = workedExampleFor(code, lesson.slug)
        return clip?.steps.length === 4 && existsSync('public/study/' + lesson.slug + '.mp4')
      }), code + ' unit ' + unit.number + ' has no clip').toBe(true)
      expect(unit.lessons.some(lesson => lesson.practiceQuestions.some(question =>
        Boolean(question.options[question.answer] && question.explanation?.trim()),
      )), code + ' unit ' + unit.number + ' has no explained practice').toBe(true)
    }
  })
})
