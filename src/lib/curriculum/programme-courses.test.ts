import { describe, expect, it } from 'vitest'
import { getSubjectNotes } from './lesson-notes-loader'
import { getManifestSubject, getManifestSubjectsForSemester } from './manifest-data'
import { programmeTerms, studyProgramme } from './programme-courses'

describe('student curriculum', () => {
  it('recognizes both department and programme codes', () => {
    expect(['COMP', 'DCOMP', 'CIOT', 'DCIOT'].map(studyProgramme)).toEqual(['DCOMP', 'DCOMP', 'DCIOT', 'DCIOT'])
    expect(programmeTerms()).toHaveLength(12)
    expect(new Set(programmeTerms().flatMap(t => t.subjects.map(s => s.officialSubjectCode))).size).toBe(86)
  })

  it.each(programmeTerms())('matches $programmeCode semester $semesterNumber across study pages', term => {
    const courses = getManifestSubjectsForSemester(term.programmeCode, term.semesterNumber)
    expect(courses.map(c => c.code)).toEqual(term.subjects.map(s => s.officialSubjectCode))
    for (const course of courses) {
      const notes = getSubjectNotes(course.code)
      if (notes) expect(notes).toMatchObject({ semester: term.semesterNumber, credits: course.credits })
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
