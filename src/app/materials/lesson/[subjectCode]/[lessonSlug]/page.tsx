import { libraryFilters, relocatedNote, studyLink } from '@/app/materials/study-links'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Clock, BarChart3 } from 'lucide-react'
import { getCurrentUser } from '@/lib/auth'
import { TopBar } from '@/components/layout/top-bar'
import { Footer } from '@/components/layout/footer'
import { getSubjectNotes, findLessonBySlug, getAdjacentLessons } from '@/lib/curriculum/lesson-notes-loader'
import { findMaterialVideo } from '@/features/learning/server/material-video'
import { workedExampleFor } from '@/components/learning/worked-examples'
import { LessonNotesView } from '@/components/learning/lesson-notes-view'

export const dynamic = 'force-dynamic'

export default async function MaterialsLessonPage({
  params, searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
  params: Promise<{ subjectCode: string; lessonSlug: string }>
}) {
  const user = await getCurrentUser()
  const { subjectCode, lessonSlug } = await params
  const filters = libraryFilters(await searchParams)
  const mode = filters.get('mode') ?? 'read'
  const base = '/materials/lesson/' + encodeURIComponent(subjectCode) + '/'
  if (!user) {
    const callback = studyLink(base + encodeURIComponent(lessonSlug), filters, mode)
    redirect('/sign-in?callbackUrl=' + encodeURIComponent(callback))
  }
  const subjectNotes = getSubjectNotes(subjectCode)
  if (!subjectNotes) notFound()

  const match = findLessonBySlug(subjectCode, lessonSlug)
  if (!match) {
    const moved = relocatedNote(subjectCode, lessonSlug)
    if (moved && findLessonBySlug(subjectCode, moved)) redirect(studyLink(base + encodeURIComponent(moved), filters, mode))
    const firstLesson = subjectNotes.units[0]?.lessons[0]
    if (!firstLesson) notFound()
    redirect(studyLink(base + firstLesson.slug, filters, mode))
  }

  const { lesson, unit, subject } = match
  const { prev, next } = getAdjacentLessons(subjectCode, lessonSlug)

  const reviewedVideo = await findMaterialVideo(user.id,subjectCode,subject.semester,unit.number,lesson.title).catch(() => null)

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopBar />
      <main className="flex-1 page-wipe">
        <div className="mx-auto max-w-7xl flex flex-wrap gap-4 items-center px-4 pt-5 text-sm sm:px-6 lg:px-8">
          <Link className="inline-flex items-center gap-2 text-primary" href={studyLink('/materials', filters, undefined, subjectCode)}><ArrowLeft size={16}/>{subject.subjectName}</Link>
          <span>Unit {unit.number}</span>
          <span className="inline-flex items-center gap-1"><Clock size={14}/>{lesson.durationMin} min</span>
          <span className="inline-flex items-center gap-1 capitalize"><BarChart3 size={14}/>{lesson.difficulty}</span>
        </div>
        {/* Presentation Deck */}
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <LessonNotesView
            key={subjectCode + ':' + lesson.slug}
            studentId={user.id}
            example={workedExampleFor(subjectNotes.subjectCode, lesson.slug)}
            reviewedVideo={reviewedVideo}
            lesson={lesson}
            subject={subjectNotes}
            prevHref={prev ? studyLink(base + encodeURIComponent(prev.slug), filters, mode) : null}
            nextHref={next ? studyLink(base + encodeURIComponent(next.slug), filters, mode) : null}
            prevTitle={prev?.title}
            nextTitle={next?.title}
          />
        </div>
      </main>
      <Footer />
    </div>
  )
}
