'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { readResults, saveResult, studyResultHref, type StudyResult } from '@/lib/study-results'

type ResultInput<T> = T extends StudyResult ? Omit<T, 'date'> & { student: string } : never

export function SaveStudyResult(props: ResultInput<StudyResult>) {
  const { student, mode, name, score, total, runId, scope } = props
  const code = scope === 'semester' ? undefined : props.code
  const programme = scope === 'semester' ? props.programme : undefined
  const semester = scope === 'semester' ? props.semester : undefined
  const written = useRef(false)
  const [saved, setSaved] = useState<boolean | null>(null)
  useEffect(() => {
    if (written.current) return
    written.current = true
    const common = { name, score, total, date: Date.now() }
    const result = scope === 'semester' && programme && semester && runId
      ? saveResult(student, { ...common, mode: 'exams', scope, programme, semester, runId })
      : code ? saveResult(student, { ...common, mode, code, runId }) : false
    setSaved(result)
  }, [student, mode, name, code, score, total, scope, programme, semester, runId])

  return <p role="status" className="my-3 text-center text-sm">
    {saved === true && <>Saved on this browser. <Link className="font-bold underline" href="/analytics">See recent scores</Link></>}
    {saved === false && 'This browser couldn’t save your result.'}
  </p>
}

export function RecentResults({ student }: { student: string }) {
  const [results] = useState(() => readResults(student))
  if (!results.length) return null

  return (
    <section className="rounded-xl border-2 border-foreground bg-card p-4 sm:p-6">
      <h2 className="text-xl font-bold">Recent scores</h2>
      <p className="mb-3 text-sm text-muted-foreground">Last five rounds on this browser. Select a round to try that subject or semester again.</p>
      {results.slice(0, 5).map((result, index) => (
        <Link key={index} href={studyResultHref(result)}
          className="flex items-center justify-between gap-3 border-t py-3 hover:underline">
          <span className="flex flex-col">
            <small className="font-mono uppercase text-primary">
              {result.mode === 'exams' ? 'Timed exam' : 'Practice'} · {new Date(result.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
            </small>
            <strong>{result.name}</strong>
          </span>
          <strong className="text-xl tabular-nums">{result.score}/{result.total}</strong>
        </Link>
      ))}
    </section>
  )
}
