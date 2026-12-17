import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { findLessonBySlug } from '@/lib/curriculum/lesson-notes-loader'
import { workedExampleFor } from './worked-examples'
import examples from './examples.json'

describe('worked examples', () => {
  it.each(Object.entries(examples))('links %s to a lesson, playable asset and unique answer', (slug, entry) => {
    expect(findLessonBySlug(entry.subject, slug)?.lesson.slug).toBe(slug)
    expect(workedExampleFor(entry.subject, slug)).toEqual(entry)
    expect(readFileSync('public/study/' + slug + '.mp4').toString('ascii', 4, 8)).toBe('ftyp')
    expect(entry.steps).toHaveLength(4)
    expect(new Set(entry.check.options).size).toBe(3)
    expect(entry.check.options[entry.check.answer]).toBeTruthy()
    expect(entry.check.explanation).toBeTruthy()
  })
  it('only uses the matching course or the verified Data Structures alias', () => {
    expect(workedExampleFor('R23CI2602', 'stacks')).toEqual(examples.stacks)
    expect(workedExampleFor('R23CP2406', 'stacks')).toBeNull()
    expect(workedExampleFor('R23CP2402', 'toString')).toBeNull()
  })
})
