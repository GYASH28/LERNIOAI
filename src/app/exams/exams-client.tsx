'use client'

import { useState, useEffect, useRef } from 'react'
import { missedUnitPlan } from '@/lib/quiz/review-plan'
import { saveResult } from '@/lib/study-results'
import { studyRoute } from '@/lib/revision/study-route'
import { discardExamDraft, examQuestionsSchema, readExamDraft, remainingSeconds, saveExamDraft, type ExamDraft, type ExamPreset, type ExamQuestion } from '@/lib/quiz/exam-draft'
import { SaveStudyResult } from '@/components/learning/study-results'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { FileText, Clock, PlayCircle, CheckCircle2, XCircle, RotateCw, Award, Timer, ArrowLeft, Home, BookOpen } from 'lucide-react'

interface SubjectInfo { code: string; name: string; credits: number; quizCount: number; coverageFocus: string; units: {number:number; title:string; count:number}[] }

type Preset = ExamPreset

const PRESETS: { key: Preset; label: string; count: number; timeMin: number; icon: typeof Clock; desc: string }[] = [
  { key: 'quick',    label: 'Quick Quiz',     count: 5,  timeMin: 5,   icon: PlayCircle,  desc: '5 questions · 5 min' },
  { key: 'short',    label: 'Short Test',     count: 10, timeMin: 10,  icon: Clock,       desc: '10 questions · 10 min' },
  { key: 'medium',   label: 'Chapter Test',   count: 20, timeMin: 20,  icon: FileText,    desc: '20 questions · 20 min' },
  { key: 'long',     label: 'Half Exam',      count: 35, timeMin: 45,  icon: FileText,    desc: '35 questions · 45 min' },
  { key: 'full',     label: 'Full Mock',      count: 50, timeMin: 90,  icon: Award,       desc: '50 questions · 90 min' },
  { key: 'marathon', label: 'Marathon (up to 70)', count: 70, timeMin: 120, icon: Award,       desc: 'Up to 70 questions · 2 hours' },
]

export function ExamsClient({ student, subjects, programme, semester, mixedCount }: { student: string; subjects: SubjectInfo[]; programme: ExamDraft['scope']['programme']; semester: number; mixedCount: number }) {
  const params = useSearchParams()
  const requested = params.get('subject')?.trim().toUpperCase() ?? ''
  const [scopeUnits, setScopeUnits] = useState<Record<string, number>>(() => {
    const unit = Number(params.get('unit'))
    return subjects.some(s => s.code === requested && s.units.some(item => item.number === unit && item.count > 0))
      ? { [requested]: unit } : {}
  })
  const [missedOnly, setMissedOnly] = useState(false)
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null)
  const [preset, setPreset] = useState<Preset>('medium')
  const [questions, setQuestions] = useState<ExamQuestion[]>([])
  const [currentQ, setCurrentQ] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [showResults, setShowResults] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingCode, setLoadingCode] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [timeLeft, setTimeLeft] = useState(0)
  const [examStarted, setExamStarted] = useState(false)

  const [saved, setSaved] = useState<ExamDraft | null>(null)
  const [draftReady, setDraftReady] = useState(false)
  const [storageIssue, setStorageIssue] = useState(false)
  const activeDraft = useRef<ExamDraft | null>(null)
  const writable = useRef(false)
  const [runId, setRunId] = useState<string>()

  useEffect(() => {
    const refresh = () => setSaved(readExamDraft(student, programme, semester))
    refresh()
    setDraftReady(true)
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [student, programme, semester])
  const currentPreset = PRESETS.find(p => p.key === preset)!

  const [deadline,setDeadline] = useState(0)

  const finishExam = () => {
    const draft = activeDraft.current
    if (draft) {
      const common = { mode: 'exams' as const, runId: draft.id, date: Date.now(), total: draft.questions.length,
        score: draft.questions.reduce((sum, question, i) => sum + Number(answers[i] === question.answer), 0) }
      const entry = draft.subject === 'semester'
        ? { ...common, scope: 'semester' as const, programme, semester, name: `Semester ${semester} mix` }
        : { ...common, code: draft.subject, name: subjects.find(subject => subject.code === draft.subject)?.name ?? draft.subject }
      if (saveResult(student, entry)) discardExamDraft(student, programme, semester, draft.id)
      activeDraft.current = null
    }
    setSaved(null)
    setShowResults(true)
    setExamStarted(false)
  }

  useEffect(() => {
    if (!examStarted || showResults) return
    const tick = () => setTimeLeft(remainingSeconds(deadline))
    tick()
    const timer = setInterval(tick, 500)
    window.addEventListener('focus', tick)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', tick)
    }
  }, [examStarted, showResults, deadline])

  useEffect(() => {
    if (examStarted && !showResults && timeLeft === 0) finishExam()
    // Subject and scope are fixed for the lifetime of this mounted exam instance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examStarted, showResults, timeLeft])

  useEffect(() => {
    const draft = activeDraft.current
    if (!examStarted || showResults || !draft || !writable.current) return
    const next = { ...draft, current: currentQ, answers }
    const stored = saveExamDraft(student, next, true)
    writable.current = stored
    activeDraft.current = next
    if (!stored) setStorageIssue(true)
  }, [answers, currentQ, examStarted, showResults, student])

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${String(sec).padStart(2, '0')}`
  }

  const openDraft = (draft: ExamDraft, alreadySaved: boolean) => {
    activeDraft.current = draft
    writable.current = alreadySaved
    setStorageIssue(!alreadySaved)
    setRunId(draft.id)
    setQuestions(draft.questions)
    setMissedOnly(false)
    setSelectedSubject(draft.subject)
    setPreset(draft.preset)
    if (draft.subject !== 'semester') setScopeUnits(old => ({ ...old, [draft.subject]: draft.unit }))
    setCurrentQ(draft.current)
    setAnswers(draft.answers)
    setDeadline(draft.deadline)
    setTimeLeft(remainingSeconds(draft.deadline))
    setShowResults(false)
    setExamStarted(true)
  }

  const startExam = async (subjectCode: string) => {
    if (readExamDraft(student, programme, semester)) {
      setSaved(readExamDraft(student, programme, semester))
      setError('Open or discard the saved session before starting a new one.')
      return
    }
    setLoading(true); setLoadingCode(subjectCode); setError('')
    try {
      const scope = subjectCode === 'semester' ? new URLSearchParams({ programme, semester: String(semester) }) : new URLSearchParams({ subject: subjectCode })
      const unit = subjectCode === 'semester' ? 0 : scopeUnits[subjectCode] ?? 0
      if (unit) scope.set('unit', String(unit))
      scope.set('count', String(currentPreset.count))
      const res = await fetch('/api/quiz/generate?' + scope)
      const data = await res.json()
      const parsed = examQuestionsSchema.safeParse(data?.data?.questions ?? data?.questions)
      if (!res.ok || !parsed.success) {
        setError(typeof data?.error === 'string' ? data.error : 'Could not load a valid question set.')
        return
      }
      const now = Date.now()
      const draft: ExamDraft = {
        version: 1, id: globalThis.crypto?.randomUUID?.() ?? `round-${now}-${Math.random().toString(36).slice(2)}`,
        scope: { programme, semester }, subject: subjectCode, unit, preset, startedAt: now,
        deadline: now + currentPreset.timeMin * 60000, current: 0, answers: {}, questions: parsed.data,
      }
      openDraft(draft, saveExamDraft(student, draft))
    } catch { setError('Could not load questions. Try again.') }
    finally { setLoading(false); setLoadingCode(null) }
  }

  const selectAnswer = (qIndex: number, aIndex: number) => {
    if (remainingSeconds(deadline) === 0) return
    setAnswers(old => ({ ...old, [qIndex]: aIndex }))
  }
  const reset = () => {
    activeDraft.current = null
    setSaved(readExamDraft(student, programme, semester))
    setSelectedSubject(null); setQuestions([]); setAnswers({}); setShowResults(false); setCurrentQ(0)
    setExamStarted(false); setTimeLeft(0); setError(''); setStorageIssue(false)
  }

  const score = questions.reduce((s, q, i) => s + (answers[i] === q.answer ? 1 : 0), 0)
  const percentage = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0
  const answered = Object.keys(answers).length

  // Results screen
  if (showResults) {
    return (
      <div className="rounded-lg border border-border bg-card p-4 sm:p-6">
        {/* Back button */}
        <div className="mb-4 flex items-center justify-between">
          <button
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Subjects
          </button>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Home className="h-3.5 w-3.5" />
            Dashboard
          </Link>
        </div>

        <div className="text-center mb-6">
          <Award className="mx-auto h-12 w-12 text-amber-500" />
          <h2 className="mt-3 text-xl font-bold">Exam Complete!</h2>
          <p className="mt-1 text-4xl font-bold text-primary">{percentage}%</p>
          {selectedSubject === 'semester' && runId && <SaveStudyResult student={student} mode="exams" scope="semester" programme={programme} semester={semester}
            runId={runId} name={`Semester ${semester} mix`} score={score} total={questions.length} />}
          {selectedSubject && selectedSubject !== 'semester' && <SaveStudyResult student={student} mode="exams" code={selectedSubject}
            runId={runId} name={subjects.find(s => s.code === selectedSubject)?.name ?? selectedSubject} score={score} total={questions.length} />}
          <p className="text-sm text-muted-foreground">You scored {score} out of {questions.length}</p>
          <div className="mt-2 flex justify-center gap-4 text-sm">
            <span className="flex items-center gap-1 text-green-600"><CheckCircle2 className="h-4 w-4" />{score} correct</span>
            <span className="flex items-center gap-1 text-red-600"><XCircle className="h-4 w-4" />{questions.length - score} wrong</span>
          </div>
        </div>
        {score < questions.length && <section className="mb-5 border-y border-primary/40 py-4" aria-labelledby="review-next">
          <h3 id="review-next" className="font-bold">What to revisit</h3>
          <p className="text-sm text-muted-foreground">Based on this round, with wrong answers and skipped questions counted separately.</p>
          <ul className="mt-3 space-y-3">
            {missedUnitPlan(questions, answers).map(item => <li key={item.subject + ':' + item.unit} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <div>
                <p className="text-sm font-semibold">{subjects.find(s => s.code === item.subject)?.name ?? item.subject} · Unit {item.unit}</p>
                <p className="text-xs text-muted-foreground">{item.incorrect} incorrect · {item.skipped} skipped</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link className="inline-flex min-h-11 items-center text-sm text-primary underline" href={studyRoute('/materials', item.subject)}>Open notes</Link>
                <Link className="inline-flex min-h-11 items-center text-sm text-primary underline" href={'/exams?' + new URLSearchParams({ subject: item.subject, unit: String(item.unit) })}>Practise Unit {item.unit}</Link>
              </div>
            </li>)}
          </ul>
        </section>}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
          <h3 className="font-semibold">Answer review</h3>
          <button type="button" className="min-h-11 rounded-md border px-3" aria-pressed={missedOnly} onClick={() => setMissedOnly(v => !v)}>Missed only</button>
        </div>
        {missedOnly && score === questions.length && <p role="status">No missed questions in this attempt.</p>}
        <div className="space-y-3">
          {questions.map((q, i) => {
            const userAns = answers[i]
            const isCorrect = userAns === q.answer
            if (missedOnly && isCorrect) return null
            return (
              <div key={i} className={`rounded-md border p-3 ${isCorrect ? 'border-green-500/30 bg-green-500/5' : 'border-red-500/30 bg-red-500/5'}`}>
                <div className="flex items-start gap-2">
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isCorrect ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
                    {isCorrect ? '✓' : '✗'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">Q{i + 1}. {q.question}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Your answer: <span className={isCorrect ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>{q.options[userAns] ?? 'Not answered'}</span></p>
                    {!isCorrect && <p className="text-xs text-green-600">Correct: {q.options[q.answer]}</p>}
                    <p className="mt-1 text-xs text-muted-foreground italic">{q.explanation}</p>
                    {!isCorrect && q.subjectCode && <div className="mt-2 flex flex-wrap gap-3 text-xs">
                      <Link className="inline-flex min-h-10 items-center font-semibold text-primary underline" href={studyRoute('/materials', q.subjectCode)}>Review subject notes</Link>
                      <Link className="inline-flex min-h-10 items-center font-semibold text-primary underline" href={studyRoute('/tutor', q.subjectCode, q.unitNumber, q.lessonTitle)}>Ask Tutor about this topic</Link>
                    </div>}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-6 flex gap-2">
          <button onClick={reset} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Back to Subjects</button>
          <button disabled={loading} onClick={() => { if (selectedSubject) void startExam(selectedSubject) }} className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-accent">Retry Exam</button>
        </div>
      </div>
    )
  }

  // Exam in progress
  if (selectedSubject && questions.length > 0) {
    const q = questions[currentQ]
    return (
      <div className="rounded-lg border border-border bg-card p-4 sm:p-6">
        {/* Back / exit button */}
        <div className="mb-4 flex items-center justify-between">
          <button
            onClick={() => {
              if (!storageIssue || confirm('This browser could not save the latest answers. Leave anyway?')) reset()
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {storageIssue ? 'Exit Exam' : 'Save and exit'}
          </button>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Home className="h-3.5 w-3.5" />
            Dashboard
          </Link>
        </div>

        {/* Header with timer */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">{(selectedSubject === 'semester' ? 'Semester mix' : subjects.find(s => s.code === selectedSubject)?.name)}</p>
            <p className="text-sm font-semibold">{currentPreset.label} · {questions.length} questions</p>
          </div>
          <div className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-bold ${timeLeft < 60 ? 'bg-red-500/10 text-red-600' : 'bg-primary/10 text-primary'}`}>
            <Timer className="h-4 w-4" />{formatTime(timeLeft)}
          </div>
        </div>

        {storageIssue && <p role="status" className="mb-3 text-sm">This browser couldn’t save an up-to-date copy of this run.</p>}

        {/* Progress bar */}
        <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
          <span>Question {currentQ + 1} / {questions.length}</span>
          <span>{answered} answered</span>
        </div>
        <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }} /></div>

        {/* Question */}
        <p className="mb-4 text-sm font-medium whitespace-pre-line">{q.question}</p>
        <div className="space-y-2">
          {q.options.map((opt: string, i: number) => (
            <button key={i} aria-pressed={answers[currentQ] === i} onClick={() => selectAnswer(currentQ, i)} className={`flex w-full items-center gap-2 rounded-md border px-3 py-2.5 text-left text-sm transition-colors ${answers[currentQ] === i ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-accent/50'}`}>
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-bold">{String.fromCharCode(65 + i)}</span>
              <span className="flex-1">{opt}</span>
              {answers[currentQ] === i && <CheckCircle2 className="h-4 w-4 text-primary" />}
            </button>
          ))}
        </div>

        {/* Navigation */}
        <div className="mt-4 flex items-center justify-between">
          <button onClick={() => setCurrentQ(Math.max(0, currentQ - 1))} disabled={currentQ === 0} className="rounded-md border border-border px-4 py-2 text-sm font-medium disabled:opacity-50 hover:bg-accent">← Prev</button>
          {currentQ < questions.length - 1 ? (
            <button onClick={() => setCurrentQ(currentQ + 1)} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Next →</button>
          ) : (
            <button onClick={finishExam} className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Submit Exam</button>
          )}
        </div>

        {/* Quick jump grid */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {questions.map((_, i) => (
            <button key={i} onClick={() => setCurrentQ(i)} className={`flex h-7 w-7 items-center justify-center rounded text-[10px] font-bold transition-colors ${i === currentQ ? 'bg-primary text-primary-foreground' : answers[i] !== undefined ? 'bg-green-500/20 text-green-700' : 'bg-muted text-muted-foreground hover:bg-accent'}`}>
              {i + 1}
            </button>
          ))}
        </div>
      </div>
    )
  }

  // Subject + preset selection
  return (
    <div>
      {/* Back to dashboard button */}
      <div className="mb-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
      </div>

      {saved && <section className="mb-5 grid gap-3 border-y-2 border-primary py-4" aria-labelledby="timed-saved">
        <div>
          <p className="folio">Continue studying</p>
          <h2 id="timed-saved" className="text-lg font-bold">Saved timed practice</h2>
          <p className="text-sm text-muted-foreground">
            {saved.subject === 'semester' ? `Semester ${semester} mix` : subjects.find(item => item.code === saved.subject)?.name ?? saved.subject}
            {' · '}{Object.keys(saved.answers).length} of {saved.questions.length} answered
          </p>
          <p className="text-sm text-muted-foreground">Saved on this browser for up to 7 days. The timer keeps running while you’re away.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="min-h-11 rounded-md bg-primary px-4 font-semibold text-primary-foreground" onClick={() => {
            const found = readExamDraft(student, programme, semester)
            if (found) openDraft(found, true)
            else { setSaved(null); setError('This saved round is no longer available.') }
          }}>{remainingSeconds(saved.deadline) > 0 ? 'Resume timed practice' : 'See timed-out answers'}</button>
          <button className="min-h-11 rounded-md border px-4" onClick={() => {
            if (!confirm('Discard this saved round and its unanswered questions?')) return
            if (discardExamDraft(student, programme, semester, saved.id)) setSaved(readExamDraft(student, programme, semester))
            else setError('This browser couldn’t discard the saved round.')
          }}>Discard saved round</button>
        </div>
      </section>}
      <div className="quiz-setup">
        <section className="quiz-length">
      {/* Preset selector */}
      <h2 className="mb-3 text-sm font-semibold uppercase text-muted-foreground">Choose exam type</h2>
      <div className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {PRESETS.map(p => (
          <button key={p.key} disabled={loading} aria-pressed={preset === p.key} onClick={() => setPreset(p.key)} className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${preset === p.key ? 'border-primary bg-primary/5' : 'border-border bg-card hover:bg-accent/5'}`}>
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${preset === p.key ? 'bg-primary/10' : 'bg-muted'}`}><p.icon className={`h-4 w-4 ${preset === p.key ? 'text-primary' : 'text-muted-foreground'}`} /></div>
            <div className="min-w-0"><h3 className="text-sm font-semibold">{p.label}</h3><p className="text-xs text-muted-foreground">{p.desc}</p></div>
          </button>
        ))}
      </div>

        </section>
        <section className="quiz-subjects">
      {error && <div className="mb-4 rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-700">{error}</div>}

      {/* Subject list */}
      <h2 className="mb-3 text-sm font-semibold uppercase text-muted-foreground">Choose a subject · Up to {currentPreset.count} questions</h2>
      {mixedCount > 0 && <button id="semester-mix" disabled={loading || !draftReady || Boolean(saved)} onClick={() => startExam('semester')} className="mb-3 w-full rounded-md border p-3 text-left font-medium">Semester mix · {Math.min(mixedCount, currentPreset.count)} questions</button>}
      {subjects.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
          <p className="text-sm font-semibold">No subjects available</p>
          <p className="mt-1 text-xs text-muted-foreground">Subjects will appear here once your curriculum is loaded. Try refreshing the page.</p>
        </div>
      ) : (
        <div className="question-bank divide-y border-y">
          {subjects.slice().sort((a,b)=>Number(b.code===requested)-Number(a.code===requested)).map(s => {
            const isLoadingThis = loading && loadingCode === s.code
            const available = scopeUnits[s.code] ? s.units.find(u => u.number === scopeUnits[s.code])?.count ?? 0 : s.quizCount
            return (
              <div key={s.code} className="grid gap-2 py-2">
                {s.units.length > 0 && <label className="grid gap-1 text-xs sm:flex sm:items-center">Unit for {s.name} <select disabled={loading} value={scopeUnits[s.code] ?? 0} onChange={e => setScopeUnits(prev => ({ ...prev, [s.code]: Number(e.target.value) }))} className="min-w-0 max-w-full rounded-md border bg-background p-2"><option value={0}>All units</option>{s.units.map(u => <option key={u.number} value={u.number} disabled={!u.count}>Unit {u.number}: {u.title} ({u.count})</option>)}</select></label>}
              <button data-requested={requested===s.code} onClick={() => startExam(s.code)} disabled={loading || !draftReady || Boolean(saved) || !available} className="question-subject flex items-center justify-between rounded-lg border border-border bg-card p-4 text-left transition-colors hover:border-primary/40 hover:bg-accent/5 disabled:opacity-50">
                <div className="min-w-0"><p className="text-[10px] font-semibold uppercase text-muted-foreground">{s.code}</p><h3 className="mt-1 text-sm font-medium">{s.name}</h3><p className="mt-1 text-xs text-muted-foreground">{s.credits} credits · {available > 0 ? `${Math.min(available,currentPreset.count)} questions` : "No questions available"} · {currentPreset.timeMin} min</p></div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10">{isLoadingThis ? <RotateCw className="h-4 w-4 animate-spin text-primary" /> : <PlayCircle className="h-4 w-4 text-primary" />}</div>
              </button>
              </div>
            )
          })}
        </div>
      )}
        </section>
      </div>
    </div>
  )
}
