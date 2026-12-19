import { programmeTerms, studyProgramme } from '@/lib/curriculum/programme-courses'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { getManifestSubjectsForSemester } from '@/lib/curriculum/manifest-data'
import { questionCoverage, questionPool } from '@/lib/quiz/pool'
import { ExamsClient } from './exams-client'
import { TopBar } from '@/components/layout/top-bar'
import { Footer } from '@/components/layout/footer'

export const dynamic = 'force-dynamic'

export default async function ExamsPage({ searchParams }: { searchParams: Promise<{ subject?: string; programme?: string; semester?: string; unit?: string }> }) {
  const { subject, programme, semester, unit } = await searchParams
  const requested = typeof subject === 'string' ? subject.trim().toUpperCase() : ''
  const terms = programmeTerms()
  const subjectTerm = terms.find(t => t.subjects.some(s => s.officialSubjectCode === requested))
  const requestedTerm = terms.find(t => t.programmeCode === programme && String(t.semesterNumber) === semester)
  const term = subjectTerm ?? requestedTerm
  const user = await getCurrentUser()
  const selectedUnit = typeof unit === 'string' && /^[1-9][0-9]?$/.test(unit) ? unit : ''
  const subjectQuery = new URLSearchParams({ subject: requested })
  if (selectedUnit) subjectQuery.set('unit', selectedUnit)
  if (!user) redirect('/sign-in?callbackUrl=' + encodeURIComponent(subjectTerm ? '/exams?' + subjectQuery : requestedTerm ? '/exams?' + new URLSearchParams({ programme: requestedTerm.programmeCode, semester: String(requestedTerm.semesterNumber) }) : '/exams'))

  // Get user's actual semester from DB
  let programmeCode: 'DCOMP' | 'DCIOT' = 'DCOMP'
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
  if (term) programmeCode = studyProgramme(term.programmeCode)
  semesterNumber = term?.semesterNumber ?? semesterNumber
  const subjects = getManifestSubjectsForSemester(programmeCode, semesterNumber)
  const subjectsWithQuizCount = subjects.map(s => {
    return { code: s.code, name: s.name, credits: s.credits, ...questionCoverage(s.code), coverageFocus: s.coverageFocus }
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
            <ExamsClient key={user.id + ':' + programmeCode + ':' + semesterNumber + ':' + requested + ':' + selectedUnit} student={user.id} subjects={subjectsWithQuizCount} programme={programmeCode} semester={semesterNumber} mixedCount={questionPool(subjects.map(s => s.code)).length} />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
