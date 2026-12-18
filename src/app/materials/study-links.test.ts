import { expect, it } from 'vitest'
import { libraryFilters, studyLink } from './study-links'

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
