import { studyProgramme } from '@/lib/curriculum/programme-courses'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { getManifestSubjectsForSemester } from '@/lib/curriculum/manifest-data'
import { getSubjectNotes } from '@/lib/curriculum/lesson-notes-loader'
import { ExamsClient } from './exams-client'
import { TopBar } from '@/components/layout/top-bar'
import { Footer } from '@/components/layout/footer'

export const dynamic = 'force-dynamic'

export default async function ExamsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in?callbackUrl=/exams')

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
  } catch {}
  const subjects = getManifestSubjectsForSemester(programmeCode, semesterNumber)
  const subjectsWithQuizCount = subjects.map(s => {
    const notes = getSubjectNotes(s.code)
    const quizCount = new Set(notes?.units.flatMap(u=>u.lessons.flatMap(l=>l.practiceQuestions?.map(q=>q.question.trim()) ?? []))).size
    return { code: s.code, name: s.name, credits: s.credits, quizCount, coverageFocus: s.coverageFocus }
  })

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopBar />
      <main className="flex-1 page-wipe">
        <div className="mx-auto max-w-5xl px-5 py-6 sm:px-6 lg:px-8">
          <p className="folio mb-2">Semester {semesterNumber} / Timed practice</p>
        <h1 className="text-2xl font-bold">Exams &amp; Practice Tests</h1>
          <p className="mt-1 text-sm text-muted-foreground">Test your knowledge with practice quizzes, chapter tests, and mock exams.</p>
          <div className="mt-6">
            <ExamsClient student={user.id} subjects={subjectsWithQuizCount} />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
