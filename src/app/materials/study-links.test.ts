import { expect, it } from 'vitest'
import { libraryFilters, relocatedNote, studyLink } from './study-links'

it('preserves a filtered subject search across lesson modes and sign-in', () => {
  const filters = libraryFilters({ q: 'A & B + C++', kind: 'notes', semester: '3', subject: 'old', mode: 'quick' })
  const lesson = studyLink('/materials/lesson/X/Y', filters, 'videos')
  expect(lesson).toBe('/materials/lesson/X/Y?mode=videos&q=A+%26+B+%2B+C%2B%2B&semester=3&kind=notes')
  expect(studyLink('/materials', new URL(lesson, 'https://example.org').searchParams, undefined, 'X'))
    .toBe('/materials?subject=X&q=A+%26+B+%2B+C%2B%2B&semester=3&kind=notes')
})

it('ignores unrelated and repeated query parameters', () => {
  const params = libraryFilters({ q: ['a', 'b'], redirect: '/other', callbackUrl: 'https://example.org' })
  expect(studyLink('/materials', params, 'read')).toBe('/materials')
})

it('updates a prefiltered adjacent lesson without duplicating the query string', () => {
  const link = '/materials/lesson/CP/unit?mode=videos&q=old&semester=4'
  expect(studyLink(link, libraryFilters({ semester: '4', q: 'A&B' }), 'quick'))
    .toBe('/materials/lesson/CP/unit?mode=quick&q=A%26B&semester=4')
  expect(studyLink(link, new URLSearchParams(), 'read')).toBe('/materials/lesson/CP/unit')
})

it('routes old Basic Mathematics bookmarks to the corrected lesson without confusing course codes', () => {
  expect(relocatedNote('R23CP1701', 'trigonometric-ratios')).toBe('trigonometry')
  expect(relocatedNote('r23ci1701', 'spread-and-coefficient-of-variation')).toBe('dispersion-and-consistency')
  expect(relocatedNote('R23CP1703', 'trigonometric-ratios')).toBeNull()
})
