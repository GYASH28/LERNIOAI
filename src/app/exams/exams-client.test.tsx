import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { ExamsClient } from './exams-client'
import { readResults } from '@/lib/study-results'

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }))
const props = {student:'offline-demo',programme:'DCOMP' as const,semester:3,mixedCount:2,subjects:[]}
afterEach(() => { localStorage.clear(); vi.unstubAllGlobals() })

it('resumes the exact semester mix after a remount and records one browser score', async () => {
  const q = { question:'Which unit measures data rate?', options:['bits per second','metres'], answer:0,
    subjectCode:'R23CP2404', unitNumber:1, explanation:'Data rate divides bits by time.', lessonTitle:'Introduction' }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok:true, json:async () => ({ questions:[q, { ...q, question:'Which unit expresses throughput?' }] }),
  }))
  const initial = render(<ExamsClient {...props} />)
  fireEvent.click(screen.getByRole('button',{name:/Semester mix · 2 questions/}))
  await screen.findByText('Which unit measures data rate?')
  fireEvent.click(screen.getByRole('button',{name:/bits per second/}))
  fireEvent.click(screen.getByRole('button',{name:/Next/}))
  initial.unmount()
  render(<ExamsClient {...props} />)
  fireEvent.click(await screen.findByRole('button',{name:'Resume timed practice'}))
  expect(screen.getByText('Which unit expresses throughput?')).toBeInTheDocument()
  expect(screen.getByText('1 answered')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button',{name:/bits per second/}))
  fireEvent.click(screen.getByRole('button',{name:'Submit Exam'}))
  expect(await screen.findByText('You scored 2 out of 2')).toBeInTheDocument()
  expect(readResults(props.student)).toHaveLength(1)
  expect(readResults(props.student)[0]).toMatchObject({ scope:'semester',semester:3,score:2,total:2 })
  expect(fetch).toHaveBeenCalledTimes(1)
})
