import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { guideFor } from './guides'
import { findLessonBySlug, getSubjectNotes } from './lesson-notes-loader'
import { questionPool } from '@/lib/quiz/pool'
import { workedExampleFor } from '@/components/learning/worked-examples'
import clips from '../../../content/resources/study-video-lessons.json'

const subjectCodes = ['R23CP6404', 'R23CI6604', 'R23CP1703', 'R23CI1703', 'R23CP1701', 'R23CI1701', 'R23CP2405', 'R23CI2605', 'R23CP2403', 'R23CP2404', 'R23CP1402', 'R23CI1602', 'R23CP2409', 'R23CI2610'] as const
const six = [1, 2, 3, 4, 5, 6]
describe('Reconciled curriculum study resources', () => {
  it.each(subjectCodes)('%s exposes all six syllabus units, a PDF, clips and explained unit practice', code => {
    const notes = getSubjectNotes(code)!
    expect(notes.units.map(unit => unit.number)).toEqual(six)
    const guide = guideFor(code)!
    expect(readFileSync('public' + guide).subarray(0, 5).toString()).toBe('%PDF-')
    for (const unit of notes.units) {
      expect(unit.lessons.length).toBeGreaterThan(0)
      expect(questionPool([code], unit.number).length).toBeGreaterThan(0)
      expect(unit.lessons.some(lesson => lesson.workedExamples?.length)).toBe(true)
      const clipSlugs = (clips[code] as Record<string, string[]>)[unit.number]
      expect(clipSlugs).toHaveLength(1)
      expect(findLessonBySlug(code, clipSlugs[0])?.unit.number).toBe(unit.number)
      expect(workedExampleFor(code, clipSlugs[0])?.steps).toHaveLength(4)
    }
  })

  it('keeps Software Engineering tracks and their published theory grids separate', () => {
    expect(getSubjectNotes('R23CP2409')?.units.map(unit => unit.theoryMarks)).toEqual([10, 15, 10, 15, 10, 10])
    expect(getSubjectNotes('R23CI2610')?.units.map(unit => unit.theoryMarks)).toEqual([10, 10, 15, 10, 15, 10])
    expect(findLessonBySlug('R23CP2409', 'design-and-testing')?.unit.number).toBe(4)
    expect(findLessonBySlug('R23CI2610', 'se-ci-cost-risk')?.unit.number).toBe(4)
    expect(findLessonBySlug('R23CP2409', 'process-models')?.unit.number).toBe(1)
    expect(guideFor('R23CP2409')).not.toBe(guideFor('R23CI2610'))
  })

  it.each(['R23CP6404', 'R23CI6604'])('%s keeps familiar C++ note URLs at the corrected units', code => {
    expect(findLessonBySlug(code, 'constructors-and-destructors')?.unit.number).toBe(3)
    expect(findLessonBySlug(code, 'inheritance')?.unit.number).toBe(4)
    expect(findLessonBySlug(code, 'polymorphism')?.unit.number).toBe(5)
  })

  it('uses official Data Communication unit ordering and the sourced theory marks', () => {
    expect(findLessonBySlug('R23CP2404', 'sampling-pcm-and-analog-modulation')?.unit.number).toBe(3)
    expect(findLessonBySlug('R23CP2404', 'circuit-switching-and-packet-switching')?.unit.number).toBe(4)
    expect(getSubjectNotes('R23CP2404')?.units.map(unit => unit.theoryMarks)).toEqual([10, 10, 15, 15, 10, 10])
  })

  it.each(['R23CP1402', 'R23CI1602'])('%s places OpenGL and Blender in the verified practical course order', code => {
    expect(findLessonBySlug(code, 'opengl-transformations-and-projection')?.unit.number).toBe(2)
    expect(findLessonBySlug(code, '3d-modeling-basics')?.unit.number).toBe(4)
    expect(getSubjectNotes(code)?.units.every(unit => unit.weightage === null && !unit.theoryMarks)).toBe(true)
  })

  it('keeps official 8086, paging and interfacing distinct and records the 70-mark theory grid', () => {
    const notes = getSubjectNotes('R23CP2403')!
    expect(notes.units.map(unit => unit.theoryMarks)).toEqual([10, 15, 10, 10, 10, 15])
    expect(findLessonBySlug('R23CP2403', '8085-instruction-set')).toBeNull()
    expect(findLessonBySlug('R23CP2403', '80386-and-pentium-address-translation')?.unit.number).toBe(4)
    expect(findLessonBySlug('R23CP2403', '8086-support-chips-and-memory-banks')?.unit.number).toBe(6)
  })

  it.each(['R23CP2405', 'R23CI2605'])('%s covers Visual Basic and does not present web lessons as official material', code => {
    expect(findLessonBySlug(code, 'advanced-html5')).toBeNull()
    expect(findLessonBySlug(code, 'vbnet-winforms-controls')?.unit.number).toBe(4)
    expect(findLessonBySlug(code, 'vbnet-adonet-and-local-data')?.unit.number).toBe(6)
    expect(getSubjectNotes(code)?.units.every(unit => unit.weightage === null)).toBe(true)
  })

  it.each(['R23CP1701', 'R23CI1701'])('%s includes calculus applications and statistics, not integration', code => {
    expect(findLessonBySlug(code, 'tangents-normals-and-extrema')?.unit.number).toBe(5)
    expect(findLessonBySlug(code, 'dispersion-and-consistency')?.unit.number).toBe(6)
    expect(findLessonBySlug(code, 'integration')).toBeNull()
  })

  it.each(['R23CP1703', 'R23CI1703'])('%s separates linear-system iterations from nonlinear roots', code => {
    expect(findLessonBySlug(code, 'jacobi-and-gauss-seidel')?.unit.number).toBe(3)
    expect(findLessonBySlug(code, 'probability')?.unit.number).toBe(4)
    expect(findLessonBySlug(code, 'numerical-methods')?.unit.number).toBe(6)
    expect(findLessonBySlug(code, 'vectors')).toBeNull()
  })
})
