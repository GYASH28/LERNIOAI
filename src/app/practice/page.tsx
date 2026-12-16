import { redirect } from 'next/navigation'
import { TopBar } from "@/components/layout/top-bar"
import { Footer } from "@/components/layout/footer"
import { getCurrentUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { getProgrammeByDepartmentCode } from '@/lib/campus-auth'
import { uniqueQuestions } from '@/lib/quiz-question-pool'
import { getManifestSubjectsForSemester } from '@/lib/curriculum/manifest-data'
import { getSubjectNotes } from '@/lib/curriculum/lesson-notes-loader'
import { PracticeClient } from './practice-client'

export const dynamic = 'force-dynamic'

export default async function PracticePage() {
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in?callbackUrl=/practice')

  // Get user's actual semester from DB
  let programmeCode = 'DCOMP'
  let semesterNumber = 1
  try {
    const dbUser = await db.user.findUnique({
      where: { id: user.id },
      select: { semesterNumber: true, departmentCode: true },
    })
    if (dbUser) {
      const department = dbUser.departmentCode?.trim().toUpperCase()
      programmeCode = department === 'DCIOT' ? 'DCIOT' : getProgrammeByDepartmentCode(department)?.programmeCode ?? 'DCOMP'
      semesterNumber = dbUser.semesterNumber && dbUser.semesterNumber >= 1 && dbUser.semesterNumber <= 6 ? dbUser.semesterNumber : 1
    }
  } catch {}
  const subjects = getManifestSubjectsForSemester(programmeCode, semesterNumber)
  const subjectsWithQuizCount = subjects.map(s => {
    const notes = getSubjectNotes(s.code)
    const quizCount = notes ? uniqueQuestions(notes.units.flatMap(u => u.lessons.flatMap(l => l.practiceQuestions ?? []))).length : 0
    return { code: s.code, name: s.name, quizCount, coverageFocus: s.coverageFocus }
  })

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopBar />
      <main className="flex-1 page-wipe bg-background text-foreground">
      <div className="quest-workspace">
        <header className="quest-practice-banner"><p className="quest-eyebrow">Practice arena / R23</p><h1>Train your brain.</h1><p className="text-sm">Pick a subject and your challenge length. Real lesson questions, instant explanations, no filler.</p></header>
        <div className="mt-6">
          <PracticeClient subjects={subjectsWithQuizCount} />
        </div>
      </div>
    </main>
      <Footer />
    </div>
  )
}
