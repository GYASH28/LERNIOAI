import { NextRequest } from 'next/server'
import { getSubjectNotes, type SubjectNotes } from '@/lib/curriculum/lesson-notes-loader'
import { parseQuizCount, selectQuestions, uniqueQuestions, validQuestion } from '@/lib/quiz-question-pool'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const PRESETS: Record<string, number> = {
  quick: 5, short: 10, medium: 20, long: 35, full: 50, marathon: 70,
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const subjectCode = url.searchParams.get('subject')?.trim().toUpperCase()
  const preset = url.searchParams.get('preset')
  const count = preset && Object.hasOwn(PRESETS, preset)
    ? PRESETS[preset]
    : parseQuizCount(url.searchParams.get('count'))

  if (!subjectCode || !/^[A-Z0-9_-]{1,64}$/.test(subjectCode)) {
    return Response.json({ error: 'Choose a valid subject.' }, { status: 400 })
  }

  let notes: SubjectNotes | null
  try {
    notes = getSubjectNotes(subjectCode)
  } catch {
    return Response.json({ error: 'The quiz content catalog is temporarily unavailable.' }, { status: 503 })
  }
  if (!notes) {
    return Response.json({ error: 'No lesson-based quiz questions are available for this subject yet.' }, { status: 404 })
  }

  const pool = uniqueQuestions(notes.units.flatMap(unit =>
    (Array.isArray(unit.lessons) ? unit.lessons : []).flatMap(lesson =>
      (Array.isArray(lesson.practiceQuestions) ? lesson.practiceQuestions : [])
        .filter(validQuestion)
        .map(q => ({ ...q, lessonTitle: lesson.title }))
    )
  ))
  if (!pool.length) {
    return Response.json({ error: 'No valid quiz questions are available for this subject yet.' }, { status: 404 })
  }

  const questions = selectQuestions(pool, count)
  return Response.json({
    subject: notes.subjectName,
    subjectCode,
    totalAvailable: pool.length,
    requested: count,
    preset: preset ?? 'custom',
    questions,
    ...(questions.length < count ? { notice: 'Only ' + questions.length + ' distinct questions are currently available.' } : {}),
  })
}
