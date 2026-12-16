'use client'

import { useRef, useState } from 'react'
import { validQuestion, type PracticeQuestion } from '@/lib/quiz-question-pool'
import Link from 'next/link'
import { PlayCircle, CheckCircle2, XCircle, RotateCw, ChevronRight, Zap, ArrowLeft, BookOpen } from 'lucide-react'

interface SubjectInfo { code: string; name: string; quizCount: number; coverageFocus: string }

const PRESETS = [
  { key: 'quick', label: 'Quick (5Q)', count: 5 },
  { key: 'short', label: 'Short (10Q)', count: 10 },
  { key: 'medium', label: 'Medium (20Q)', count: 20 },
  { key: 'long', label: 'Long (35Q)', count: 35 },
  { key: 'full', label: 'Full (50Q)', count: 50 },
  { key: 'marathon', label: 'Marathon (70Q)', count: 70 },
]

export function PracticeClient({ subjects }: { subjects: SubjectInfo[] }) {
  const [selected, setSelected] = useState<string | null>(null)
  const [questions, setQuestions] = useState<PracticeQuestion[]>([])
  const [current, setCurrent] = useState(0)
  const [selectedAns, setSelectedAns] = useState<number | null>(null)
  const [showAnswer, setShowAnswer] = useState(false)
  const [score, setScore] = useState(0)
  const [loading, setLoading] = useState(false)
  const [loadingCode, setLoadingCode] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [presetCount, setPresetCount] = useState(5)
  const [notice, setNotice] = useState('')
  const pending = useRef(false)
  const answered = useRef(false)

  const start = async (code: string) => {
    if (pending.current) return
    pending.current = true
    setLoading(true); setLoadingCode(code); setError(''); setNotice('')
    try {
      const res = await fetch(`/api/quiz/generate?subject=${encodeURIComponent(code)}&count=${presetCount}`, { cache: 'no-store' })
      const data = await res.json()
      const raw: unknown = data?.data?.questions ?? data?.questions
      const qs = Array.isArray(raw) ? raw.filter(validQuestion) : []
      if (!res.ok || qs.length === 0) { setError(typeof data?.error === 'string' ? data.error : 'No questions available.'); return }
      answered.current = false
      setNotice(typeof data.notice === 'string' ? data.notice : '')
      setQuestions(qs); setSelected(code); setCurrent(0); setSelectedAns(null); setShowAnswer(false); setScore(0); setDone(false)
    } catch { setError('Failed to load. Please retry.') }
    finally { pending.current = false; setLoading(false); setLoadingCode(null) }
  }

  const answer = (i: number) => { if (answered.current || !questions[current]) return; answered.current = true; setSelectedAns(i); setShowAnswer(true); if (i === questions[current].answer) setScore(s => s + 1) }
  const next = () => { if (!answered.current) return; answered.current = false; if (current + 1 >= questions.length) { setDone(true) } else { setCurrent(current + 1); setSelectedAns(null); setShowAnswer(false) } }
  const reset = () => { setSelected(null); setQuestions([]); setScore(0); setDone(false); setError('') }

  if (done) return (
    <div className="rounded-lg border border-border bg-card p-6 text-center">
      <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
      <h2 className="mt-3 text-xl font-bold">Practice Complete!</h2>
      <p className="text-4xl font-bold text-primary">{score}/{questions.length}</p>
      <p className="text-sm text-muted-foreground">{Math.round((score / questions.length) * 100)}% correct</p>
      <div className="mt-4 flex justify-center gap-2">
        <button onClick={reset} className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-accent">Back to Subjects</button>
        <button onClick={() => { reset(); if (selected) void start(selected) }} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Try Again</button>
      </div>
    </div>
  )

  if (selected && questions.length > 0) {
    const q = questions[current]
    return (
      <div className="rounded-lg border border-border bg-card p-4 sm:p-6">
        {notice && <p role="status" className="mb-3 rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">{notice}</p>}
        {/* Exit button */}
        <div className="mb-3 flex items-center justify-between">
          <button
            onClick={() => { if (confirm('Leave the practice? Your progress will be lost.')) reset() }}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Exit
          </button>
          <span className="flex items-center gap-1 text-xs font-bold text-primary"><Zap className="h-3 w-3" />Score: {score}</span>
        </div>
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Question {current + 1} / {questions.length}</span>
          <span className="text-xs text-muted-foreground">{subjects.find(s => s.code === selected)?.name}</span>
        </div>
        <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${((current + 1) / questions.length) * 100}%` }} /></div>
        <p className="mb-4 text-sm font-medium whitespace-pre-line">{q.question}</p>
        <div className="space-y-2">
          {q.options.map((opt: string, i: number) => {
            const isCorrect = showAnswer && i === q.answer
            const isWrong = showAnswer && selectedAns === i && i !== q.answer
            return (
              <button key={i} onClick={() => answer(i)} disabled={showAnswer} className={`flex w-full items-center gap-2 rounded-md border px-3 py-2.5 text-left text-sm transition-colors ${isCorrect ? 'border-green-500 bg-green-500/10 text-green-700' : isWrong ? 'border-red-500 bg-red-500/10 text-red-700' : 'border-border hover:bg-accent/50'} ${showAnswer ? 'cursor-default' : 'cursor-pointer'}`}>
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-bold">{String.fromCharCode(65 + i)}</span>
                <span className="flex-1">{opt}</span>
                {isCorrect && <CheckCircle2 className="h-4 w-4 text-green-600" />}
                {isWrong && <XCircle className="h-4 w-4 text-red-600" />}
              </button>
            )
          })}
        </div>
        {showAnswer && (
          <div className="mt-3 rounded-md bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground">{selectedAns === q.answer ? '✓ Correct! ' : '✗ Wrong. '}{q.explanation}</p>
            <button onClick={next} className="mt-2 rounded-md bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground">{current + 1 >= questions.length ? 'Finish' : 'Next →'}</button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div>
      {/* Back to dashboard */}
      <div className="mb-4">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
      </div>

      {/* Preset selector */}
      <h2 className="mb-3 text-sm font-semibold uppercase text-muted-foreground">Choose Practice Length</h2>
      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {PRESETS.map(p => (
          <button key={p.key} onClick={() => setPresetCount(p.count)} className={`rounded-lg border p-3 text-center transition-colors ${presetCount === p.count ? 'border-primary bg-primary/5' : 'border-border bg-card hover:bg-accent/5'}`}>
            <p className="text-xs font-semibold">{p.label}</p>
          </button>
        ))}
      </div>

      {error && <div role="alert" className="mb-4 rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-700">{error}</div>}

      {/* Subject list */}
      <h2 className="mb-3 text-sm font-semibold uppercase text-muted-foreground">Select a Subject ({presetCount} questions)</h2>
      {subjects.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
          <p className="text-sm font-semibold">No subjects available</p>
          <p className="mt-1 text-xs text-muted-foreground">Subjects will appear here once your curriculum is loaded. Try refreshing the page.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {subjects.map(s => {
            const isLoadingThis = loading && loadingCode === s.code
            return (
              <button key={s.code} onClick={() => start(s.code)} disabled={loading || s.quizCount === 0} className="flex items-center justify-between rounded-lg border border-border bg-card p-4 text-left transition-colors hover:border-primary/40 hover:bg-accent/5 disabled:opacity-50">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase text-muted-foreground">{s.code}</p>
                  <h3 className="mt-1 text-sm font-medium">{s.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{s.quizCount > 0 ? `${s.quizCount} practice questions` : 'Question bank not yet available'}</p>
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10">
                  {isLoadingThis ? <RotateCw className="h-4 w-4 animate-spin text-primary" /> : <PlayCircle className="h-4 w-4 text-primary" />}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
