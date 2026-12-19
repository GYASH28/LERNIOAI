import { describe, expect, it } from 'vitest'
import { getSubjectNotes } from './lesson-notes-loader'
import { getManifestSubject, getManifestSubjectsForSemester, resolvePracticeCode } from './manifest-data'
import { programmeTerms, studyProgramme } from './programme-courses'

describe('student curriculum', () => {
  it('recognizes both department and programme codes', () => {
    expect(['COMP', 'DCOMP', 'CIOT', 'DCIOT'].map(studyProgramme)).toEqual(['DCOMP', 'DCOMP', 'DCIOT', 'DCIOT'])
    expect(programmeTerms()).toHaveLength(12)
    expect(new Set(programmeTerms().flatMap(t => t.subjects.map(s => s.officialSubjectCode))).size).toBe(86)
  })

  it('resolves Analytics titles without mixing programmes or guessing partial matches', () => {
    expect(resolvePracticeCode(' Data Structures ', 'DCOMP')).toBe('R23CP2402')
    expect(resolvePracticeCode('data structure using c', 'DCOMP')).toBe('R23CP2402')
    expect(resolvePracticeCode('Data Structures', 'DCIOT')).toBe('R23CI2602')
    expect(resolvePracticeCode('R23CI5602', 'DCOMP')).toBe('R23CI5602')
    expect(resolvePracticeCode('Data', 'DCOMP')).toBeUndefined()
    expect(resolvePracticeCode('Embedded Operating System', 'DCOMP')).toBeUndefined()
  })

  it.each(programmeTerms())('matches $programmeCode semester $semesterNumber across study pages', term => {
    const courses = getManifestSubjectsForSemester(term.programmeCode, term.semesterNumber)
    expect(courses.map(c => c.code)).toEqual(term.subjects.map(s => s.officialSubjectCode))
    for (const course of courses) {
      const notes = getSubjectNotes(course.code)
      expect(notes, course.code).toMatchObject({ subjectCode: course.code, semester: term.semesterNumber, credits: course.credits })
      expect(notes?.units.flatMap(u => u.lessons).length).toBeGreaterThan(0)
      expect(course.totalMarks).toBe(term.subjects.find(s => s.officialSubjectCode === course.code)?.assessment.totalMarks)
    }
  })

  it.each([
    ['R23CI1702', 'R23CP1702'], ['R23CI2201', 'R23CP2201'], ['R23CI4701', 'R23CP4701'],
    ['R23CI1301', 'R23CP1301'], ['R23CI5602', 'R23CP5402'],
  ])('identifies the source of %s and offers usable practice', (code, source) => {
    const notes = getSubjectNotes(code)!
    expect(notes.sharedFrom).toBe(source)
    const lessons = notes.units.flatMap(unit => unit.lessons)
    expect(new Set(lessons.map(lesson => lesson.slug)).size).toBe(lessons.length)
    for (const lesson of lessons) {
      expect(lesson.workedExamples?.[0].solution).toBeTruthy()
      expect(lesson.flashcards?.every(card => card.front && card.back)).toBe(true)
      expect(lesson.flashcards?.length).toBeGreaterThan(0)
      expect(lesson.practiceQuestions.length).toBeGreaterThan(0)
      for (const question of lesson.practiceQuestions) {
        expect(new Set(question.options).size).toBe(question.options.length)
        expect(question.options[question.answer]).toBeTruthy()
        expect(question.explanation).toBeTruthy()
        expect(question.options.join(' ')).not.toContain('A core concept in')
      }
    }
  })

  it('keeps IoT Architecture in semester five and separates the operating systems courses', () => {
    expect(getManifestSubject('DCIOT', 4, 'R23CI2609')).toBeNull()
    expect(getManifestSubject('DCIOT', 5, 'R23CI2609')?.resources.length).toBeGreaterThan(0)
    expect(getManifestSubject('DCIOT', 4, 'R23CP2406')).toBeNull()
    expect(getManifestSubject('DCIOT', 4, 'R23CI2606')?.name).toContain('Embedded')
    expect(getManifestSubject('DCOMP', 4, 'R23CP2406')?.name).toBe('Operating System')
  })
})
