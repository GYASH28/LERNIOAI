import { NextRequest } from 'next/server'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseQuizCount, selectQuestions, uniqueQuestions, validQuestion } from '@/lib/quiz-question-pool'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

interface SubjectNotes {
  subjectCode: string
  subjectName: string
  units: { lessons: { title: string; practiceQuestions?: unknown[] }[] }[]
}

const NOTES_DIR = join(process.cwd(), 'content', 'lesson-notes')
let notesCache: Map<string, SubjectNotes> | undefined

function loadAllNotes(): Map<string, SubjectNotes> {
  if (notesCache) return notesCache
  const result = new Map<string, SubjectNotes>()
  for (const file of readdirSync(NOTES_DIR).filter(f => f.endsWith('.json'))) {
    try {
      const notes = JSON.parse(readFileSync(join(NOTES_DIR, file), 'utf-8')) as SubjectNotes
      if (typeof notes.subjectCode !== 'string' || !Array.isArray(notes.units)) continue
      result.set(notes.subjectCode.toUpperCase(), notes)
    } catch {
      console.warn('[quiz] Skipping invalid notes file:', file)
    }
  }
  notesCache = result
  return result
}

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

  let notes: SubjectNotes | undefined
  try {
    notes = loadAllNotes().get(subjectCode)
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
