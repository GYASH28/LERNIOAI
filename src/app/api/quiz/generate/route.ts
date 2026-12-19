import type { NextRequest } from 'next/server'
import { getSubjectNotes } from '@/lib/curriculum/lesson-notes-loader'
import { programmeTerms } from '@/lib/curriculum/programme-courses'
import { balancedQuestions, questionPool } from '@/lib/quiz/pool'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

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
  const programme = url.searchParams.get('programme')
  const semester = url.searchParams.get('semester')
  const mixed = !subjectCode && programme !== null && semester !== null
  const unitParam = url.searchParams.get('unit')
  const unit = unitParam === null ? undefined : Number(unitParam)
  if ((!subjectCode && !mixed) || (subjectCode && (programme || semester)) ||
      !Number.isInteger(count) || count < 1 || count > 100 ||
      (unit !== undefined && (mixed || !Number.isInteger(unit) || unit < 1 || unit > 30))) {
    return Response.json({error:'Select a subject or semester and between 1 and 100 questions.'},{status:400})
  }
  const term = mixed ? programmeTerms().find(item => item.programmeCode === programme && String(item.semesterNumber) === semester) : undefined
  if (mixed && !term) return Response.json({error:'Semester not found.'},{status:404})
  const codes = subjectCode ? [subjectCode.trim().toUpperCase()] : [...new Set(term!.subjects.map(s => s.officialSubjectCode))]
  const questions = questionPool(codes, unit)
  if (!questions.length) return Response.json({error:'No explained practice questions for this selection yet.'},{status:404})
  return Response.json({
    subject: subjectCode ? (getSubjectNotes(codes[0])?.subjectName ?? subjectCode) : `Semester ${semester} mix`,
    subjectCode,
    totalAvailable: questions.length,
    requested: count,
    preset: preset ?? 'custom',
    questions: balancedQuestions(questions, count),
  })
}
