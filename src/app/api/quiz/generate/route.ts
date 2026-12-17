import type { NextRequest } from 'next/server'
import { getSubjectNotes, type PracticeQuestion } from '@/lib/curriculum/lesson-notes-loader'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Shuffle answer options and track the correct index
function shuffleOptions(q: PracticeQuestion): PracticeQuestion {
  const correctAnswer = q.options[q.answer]
  const shuffledOpts = shuffle(q.options)
  return {
    ...q,
    options: shuffledOpts,
    answer: shuffledOpts.indexOf(correctAnswer),
  }
}

// Quiz presets
const PRESETS: Record<string, number> = {
  'quick': 5,
  'short': 10,
  'medium': 20,
  'long': 35,
  'full': 50,
  'marathon': 70,
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const subjectCode = url.searchParams.get('subject')
  const preset = url.searchParams.get('preset')
  const count = preset && Object.hasOwn(PRESETS, preset) ? PRESETS[preset] : Number(url.searchParams.get('count') ?? 10)
  if (!subjectCode || !Number.isInteger(count) || count < 1 || count > 100) {
    return Response.json({error:'Select a subject and between 1 and 100 questions.'},{status:400})
  }

  const notes = getSubjectNotes(subjectCode)
  const pool = notes?.units.flatMap(unit => unit.lessons.flatMap(lesson =>
    (lesson.practiceQuestions ?? []).map(q => ({...q, lessonTitle:lesson.title}))
  )) ?? []
  const questions = Array.from(new Map(pool.map(q => [q.question.trim(), q])).values())
  if (!questions.length) return Response.json({error:'No practice questions for this subject yet.'},{status:404})
  const selected = shuffle(questions).slice(0,count).map(shuffleOptions)
  return Response.json({
    subject: notes?.subjectName ?? subjectCode,
    subjectCode,
    totalAvailable: questions.length,
    requested: count,
    preset: preset ?? 'custom',
    questions: selected,
  })
}
