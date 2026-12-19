import { describe, expect, it } from 'vitest'
import { studyRoute, tutorStudyContext } from './study-route'

describe('revision and tutor study links', () => {
  it('round trips an exact subject, unit and topic without auto-send controls', () => {
    const href = studyRoute('/tutor', 'CP123', 4, 'Pointers & C++')
    expect(tutorStudyContext(new URL(href, 'https://example.com').search)).toEqual({
      subject: 'CP123', topic: 'Pointers & C++', label: 'CP123 · Unit 4 · Pointers & C++',
    })
  })

  it('uses only the query keys supported by the destination', () => {
    expect(studyRoute('/revision', 'CP123', 2, 'Topic')).toBe('/revision?subject=CP123')
    expect(studyRoute('/materials', 'CP123', 2, 'Topic')).toBe('/materials?subject=CP123&q=Topic')
    expect(tutorStudyContext('?unit=01&topic=x').label).toBe('x')
  })
})
