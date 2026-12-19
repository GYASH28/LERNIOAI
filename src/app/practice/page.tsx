import Link from 'next/link'
import { programmeTerms, studyProgramme } from '@/lib/curriculum/programme-courses'
import { redirect } from 'next/navigation'
import { TopBar } from "@/components/layout/top-bar"
import { Footer } from "@/components/layout/footer"
import { getCurrentUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { getManifestSubjectsForSemester, resolvePracticeCode } from '@/lib/curriculum/manifest-data'
import { getSubjectNotes } from '@/lib/curriculum/lesson-notes-loader'
import { PracticeClient } from './practice-client'

export const dynamic = 'force-dynamic'

export default async function PracticePage({ searchParams }: {
  searchParams: Promise<{ subject?: string | string[] }>
}) {
  const { subject: rawSubject } = await searchParams
  const requested = typeof rawSubject === 'string' ? rawSubject.trim().toUpperCase() : ''
  const user = await getCurrentUser()
  if (!user) {
    const next = requested && requested.length <= 160 ? '/practice?subject=' + encodeURIComponent(requested) : '/practice'
    redirect('/sign-in?callbackUrl=' + encodeURIComponent(next))
  }

  // Get user's actual semester from DB
  let programmeCode = 'DCOMP'
  let semesterNumber = 1
  try {
    const dbUser = await db.user.findUnique({
      where: { id: user.id },
      select: { semesterNumber: true, departmentCode: true },
    })
    if (dbUser) {
      programmeCode = studyProgramme(dbUser.departmentCode)
      semesterNumber = dbUser.semesterNumber || 3
    }
  } catch {
    // Retain the fallback when the profile cannot be read.
  }
  const code = resolvePracticeCode(requested, programmeCode)
  const requestedTerm = programmeTerms().find(term =>
    term.subjects.some(subject => subject.officialSubjectCode === code),
  )
  const browsing = requestedTerm && (requestedTerm.semesterNumber !== semesterNumber || requestedTerm.programmeCode !== programmeCode)
  // A Materials link deliberately selects that subject even if the profile
  // remains set to a different term. Only known codes can change placement.
  programmeCode = requestedTerm?.programmeCode ?? programmeCode
  semesterNumber = requestedTerm?.semesterNumber ?? semesterNumber
  const subjects = getManifestSubjectsForSemester(programmeCode, semesterNumber)
  const subjectsWithQuizCount = subjects.map(s => {
    const notes = getSubjectNotes(s.code)
    const quizCount = new Set(notes?.units.flatMap(u=>u.lessons.flatMap(l=>l.practiceQuestions?.map(q=>q.question.trim()) ?? []))).size
    return { code: s.code, name: s.name, quizCount, coverageFocus: s.coverageFocus }
  })

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopBar />
      <main className="flex-1 page-wipe bg-background text-foreground">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <p className="folio mb-2">Semester {semesterNumber} / Self-check</p>
        {browsing && <p className="mb-3 text-sm">Browsing {programmeCode} · Semester {semesterNumber}. <Link className="underline" href="/practice">Back to my subjects</Link></p>}
        <h1 className="text-2xl font-bold">Practice</h1>
        <p className="mt-1 text-sm text-muted-foreground">Quick practice quizzes with instant feedback. Choose a subject to start.</p>
        <div className="mt-6">
          <PracticeClient requested={code} student={user.id} subjects={subjectsWithQuizCount} />
        </div>
      </div>
    </main>
      <Footer />
    </div>
  )
}
