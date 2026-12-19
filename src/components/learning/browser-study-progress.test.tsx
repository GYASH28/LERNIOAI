import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { LocalStudyProgress } from './browser-study-progress'
import { useLessonCompletion } from './lesson-completion'
import { usePracticalCompletion } from './practical-completion'

function Fixtures({ student }: { student: string }) {
  const notes = useLessonCompletion(student)
  const labs = usePracticalCompletion(student)
  return <>
    <button onClick={() => notes.toggle('R23CP6404', 'cpp-functions-and-objects')}>Toggle notes</button>
    <button onClick={() => labs.toggle('cpp-probe-dispatch')}>Toggle practical</button>
    <LocalStudyProgress student={student} />
  </>
}

describe('browser-only study record', () => {
  beforeEach(() => localStorage.clear())

  it('updates the profile, keeps the record across remounts and isolates students', () => {
    const countShown = (label: string) => within(screen.getByText(label).parentElement!).getByRole('definition').textContent
    const { unmount } = render(<Fixtures student="student-a" />)
    fireEvent.click(screen.getByRole('button', { name: 'Toggle notes' }))
    fireEvent.click(screen.getByRole('button', { name: 'Toggle practical' }))
    expect(countShown('Notes marked complete')).toBe('1')
    expect(countShown('Lernio practicals checked off')).toBe('1')
    unmount()
    const next = render(<Fixtures student="student-b" />)
    expect(countShown('Notes marked complete')).toBe('0')
    expect(countShown('Lernio practicals checked off')).toBe('0')
    next.rerender(<Fixtures student="student-a" />)
    expect(countShown('Notes marked complete')).toBe('1')
    expect(countShown('Lernio practicals checked off')).toBe('1')
    fireEvent.click(screen.getByRole('button', { name: 'Toggle practical' }))
    expect(countShown('Lernio practicals checked off')).toBe('0')
  })
})
