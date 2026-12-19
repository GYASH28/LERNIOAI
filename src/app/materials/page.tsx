import { coursePlacement } from '@/lib/curriculum/programme-courses'
import { libraryFilters, studyLink } from '@/app/materials/study-links'
import { workedExampleFor } from '@/components/learning/worked-examples'
import { ALL_PDFS } from '@/lib/curriculum/guides'
import { db } from '@/lib/db'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { MaterialsList, type MaterialSubject } from './materials-list'
import { getAvailableSubjectNotes } from '@/lib/curriculum/lesson-notes-loader'
import { TopBar } from '@/components/layout/top-bar'
import { Footer } from '@/components/layout/footer'

export const dynamic = 'force-dynamic'

export default async function MaterialsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await getCurrentUser()
  if (!user) {
    const filters = libraryFilters(await searchParams)
    const callback = studyLink('/materials', filters, undefined, filters.get('subject') ?? undefined)
    redirect('/sign-in?callbackUrl=' + encodeURIComponent(callback))
  }

  // The profile only supplies an optional shortcut; notes and downloads are
  // file-backed and should remain available if the profile lookup fails.
  const profile = await db.user.findUnique({
    where: { id: user.id },
    select: { semesterNumber: true },
  }).catch(() => null)
  const materials = buildMaterialsCatalog()
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopBar />
      <main className="flex-1 page-wipe bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <MaterialsList pdfs={materials} studentId={user.id} currentSemester={profile?.semesterNumber} />

      </div>
    </main>
      <Footer />
    </div>
  )
}

function buildMaterialsCatalog(): MaterialSubject[] {
  const catalog = new Map<string, MaterialSubject>()

  for (const resource of ALL_PDFS) {
    catalog.set(resource.code, {
      code: resource.code,
      name: resource.name,
      semester: resource.semester,
      credits: resource.credits,
      ...coursePlacement(resource.code),
      category: resource.category,
      url: resource.url,
      lessons: [],
    })
  }

  for (const notes of getAvailableSubjectNotes()) {
    const existing = catalog.get(notes.subjectCode)
    catalog.set(notes.subjectCode, {
      code: notes.subjectCode,
      name: notes.subjectName,
      sharedFrom: notes.sharedFrom,
      semester: notes.semester,
      credits: notes.credits,
      ...coursePlacement(notes.subjectCode),
      category: existing?.category ?? 'theory',
      url: existing?.url ?? null,
      lessons: notes.units.flatMap((unit) =>
        unit.lessons.map((lesson) => ({
          slug: lesson.slug,
          video: workedExampleFor(notes.subjectCode, lesson.slug)?.title,
          title: lesson.title,
          unitNumber: unit.number,
          unitTitle: unit.title,
        })),
      ),
    })
  }

  return Array.from(catalog.values()).sort(
    (a, b) => a.semester - b.semester || a.code.localeCompare(b.code),
  )
}
