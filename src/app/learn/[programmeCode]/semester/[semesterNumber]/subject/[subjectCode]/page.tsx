import { guideFor } from '@/lib/curriculum/guides'
import Link from 'next/link'
export const dynamic = 'force-dynamic'

import { notFound, redirect } from 'next/navigation'
import {
  ArrowLeft,
  BookOpen,
  PlayCircle,
  Target,
  Video,
  FileText,
  CheckCircle2,
  Layers,
  GraduationCap,
  ListChecks,
  type LucideIcon,
} from 'lucide-react'
import { getCurrentUser } from '@/lib/auth'
import { getManifestSubject } from '@/lib/curriculum/manifest-data'
import { getSubjectNotes } from '@/lib/curriculum/lesson-notes-loader'
import { YouTubePlayer } from '@/components/learning/youtube-player-lazy'
import { QuickRevisionHub } from '@/components/learning/quick-revision-hub'


export default async function SubjectLearningPage({
  params,
}: {
  params: Promise<{ programmeCode: string; semesterNumber: string; subjectCode: string }>
}) {
  const authUser = await getCurrentUser()
  const { programmeCode, semesterNumber, subjectCode } = await params
  if (!authUser) {
    redirect(`/sign-in?callbackUrl=/learn/${programmeCode}/semester/${semesterNumber}/subject/${subjectCode}`)
  }

  const semester = Number.parseInt(semesterNumber, 10)
  if (!Number.isInteger(semester)) notFound()

  const manifestSubject = getManifestSubject(programmeCode, semester, subjectCode)
  if (!manifestSubject) notFound()

  const subject = manifestSubject
  const subjectCodeResolved = subject.code
  const semesterHref = `/learn/${programmeCode}/semester/${semesterNumber}`
  const pdfUrl = guideFor(subjectCodeResolved)
  const subjectNotes = getSubjectNotes(subjectCodeResolved)
  const lessons = subjectNotes?.units.flatMap(unit => unit.lessons) ?? []
  const firstLesson = lessons[0]
  const lessonHref = firstLesson && `/materials/lesson/${subjectCodeResolved}/${firstLesson.slug}`
  const totalLessons = lessons.length
  const primaryVideos = subject.resources.filter((r) => r.role === 'primary_video')
  const alternateVideos = subject.resources.filter((r) => r.role !== 'primary_video')
  return (
    <main className="min-h-screen bg-background text-foreground">
      {/* ─── Hero ─── */}
      <section className="border-b border-border/70 bg-muted/30">
        <div className="mx-auto max-w-6xl px-5 py-6 sm:px-6 lg:px-8">
          <Link href={semesterHref} className="inline-flex w-fit items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Semester {semesterNumber}</span>
            <span className="sm:hidden">Back</span>
          </Link>
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-primary" aria-hidden="true" />
                <p className="text-sm font-semibold uppercase tracking-wide text-primary">
                  {subjectCodeResolved}{subject.category ? ` / ${subject.category}` : ''}
                </p>
                {subject.priority === 'critical' && (
                  <span className="rounded bg-red-600/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-red-600">Critical</span>
                )}
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{subject.name}</h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{subject.description}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:min-w-[320px]">
              <Metric icon={BookOpen} label="Credits" value={subject.credits} />
              <Metric icon={Layers} label="Units" value={subjectNotes?.units.length ?? 0} />
              <Metric icon={Video} label="Video links" value={subject.resources.length} />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-6 sm:px-6 lg:px-8 space-y-8">
        {subjectNotes?.sharedFrom && <p className="text-sm text-muted-foreground">
          Shared study notes from {subjectNotes.sharedFrom}. Unit order may differ from your programme.
        </p>}
        {subjectNotes && <div className="flex flex-wrap gap-4 items-center">
          <Link className="start-study" href={'/materials?subject='+subjectCodeResolved}>Open {totalLessons} {totalLessons === 1 ? 'lesson' : 'lessons'}</Link>
          <Link className="text-primary underline" href={'/practice?subject='+subjectCodeResolved}>Practise this subject</Link>
          {subject.resources.length > 0 && <a className="text-primary underline" href="#lectures">Video resources</a>}
        </div>}
        {!!subject.verifiedOutcomes?.length && <section>
          <div className="mb-4 flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="text-lg font-semibold">Course Outcomes</h2>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {subject.verifiedOutcomes.map((outcome, i) => (
              <div key={i} className="flex items-start gap-2 rounded-md border border-border bg-card p-3">
                <CheckCircle2 className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                <p className="text-sm text-muted-foreground">{outcome}</p>
              </div>
            ))}
          </div>
        </section>}

        {/* ─── Download Notes PDF ─── */}
        {(() => {
          if (!pdfUrl) return null
          return (
            <section>
              <a
                href={pdfUrl}
                download
                className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 p-3 sm:p-5 transition-colors hover:bg-primary/10"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">Study Material</p>
                  <h2 className="mt-1 text-sm font-semibold sm:text-lg">Download Notes PDF</h2>
                  <p className="mt-1 text-xs text-muted-foreground hidden sm:block sm:text-sm">
                    Save the subject guide for offline reading.
                  </p>
                </div>
                <FileText className="h-5 w-5 shrink-0 text-primary sm:h-8 sm:w-8" aria-hidden="true" />
              </a>
            </section>
          )
        })()}

        {subject.coverageFocus && <section>
          <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Coverage Focus</h2>
            <p className="mt-2 text-sm text-foreground">{subject.coverageFocus}</p>
          </div>
        </section>}

        {subject.totalMarks != null && <section>
          <div className="mb-4 flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="text-lg font-semibold">Assessment</h2>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">{subject.totalMarks} total marks</p>
          </div>
        </section>}

        {subjectNotes && <section>
          <div className="mb-4 flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="text-lg font-semibold">Unit Map</h2>
            <span className="text-xs text-muted-foreground">{totalLessons} lessons</span>
          </div>
          <div className="grid gap-3">
            {subjectNotes.units.map(u => (
                <div key={u.number} className="rounded-lg border border-border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Unit {u.number}</p>
                      <h3 className="mt-1 text-sm font-semibold sm:text-base">{u.title}</h3>
                    </div>
                  </div>
                  {u.lessons.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {u.lessons.map((lesson) => {
                        const href = `/learn/${programmeCode}/semester/${semesterNumber}/subject/${subjectCode}/lesson/${lesson.slug}`
                        return (
                          <Link
                            key={lesson.slug}
                            href={href}
                            className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                          >
                            {lesson.title}
                            {lesson.durationMin && (
                              <span className="ml-1 text-[10px] text-muted-foreground/70">· {lesson.durationMin}m</span>
                            )}
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>
            ))}
          </div>
        </section>}

        {subjectNotes && <QuickRevisionHub key={subject.code} notes={subjectNotes} />}

        {subject.resources.length > 0 && <div id="lectures" className="scroll-mt-24">
          <p className="folio">Video resources</p>
          <p className="mt-2 text-sm text-muted-foreground">These links cover the subject. For worked examples, use the video filter in Materials.</p>
        </div>}
        {primaryVideos.length > 0 && (
          <section>
            <div className="mb-4 flex items-center gap-2">
              <PlayCircle className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="text-lg font-semibold">Subject playlists and videos</h2>
              <span className="hidden text-xs text-muted-foreground sm:inline">Subject level</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {primaryVideos.map((resource, i) => (
                <YouTubePlayer
                  key={i}
                  url={resource.url}
                  title={resource.title}
                  channel={resource.channel}
                  language={resource.language}
                  description={resource.description}
                  isPlaylist={!!resource.playlistId}
                />
              ))}
            </div>
          </section>
        )}

        {/* ─── Alternate Video Lectures ─── */}
        {alternateVideos.length > 0 && (
          <section>
            <div className="mb-4 flex items-center gap-2">
              <Video className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              <h2 className="text-lg font-semibold">More explanations</h2>
              <span className="hidden text-xs text-muted-foreground sm:inline">For deeper understanding</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {alternateVideos.map((resource, i) => (
                <YouTubePlayer
                  key={i}
                  url={resource.url}
                  title={resource.title}
                  channel={resource.channel}
                  language={resource.language}
                  description={resource.description}
                  isPlaylist={!!resource.playlistId}
                />
              ))}
            </div>
          </section>
        )}

        {lessonHref && <section>
          <Link
            href={lessonHref}
            className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 p-4 sm:p-5 transition-colors hover:bg-primary/10"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Ready to start?</p>
              <h2 className="mt-1 text-base font-semibold sm:text-lg">Start with {firstLesson.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground hidden sm:block">Read the lesson, then practise with questions and flashcards.</p>
            </div>
            <PlayCircle className="h-6 w-6 shrink-0 text-primary sm:h-8 sm:w-8" aria-hidden="true" />
          </Link>
        </section>}

        {/* ─── Study Tools ─── */}
        <section>
          <div className="mb-4 flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="text-lg font-semibold">Study Tools</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Link href={`/tutor?subject=${subjectCodeResolved}`} className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-accent/5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
                <GraduationCap className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">Ask LEO</p>
                <p className="text-xs text-muted-foreground">AI tutor help</p>
              </div>
            </Link>
            <Link href={`/practice?subject=${subjectCodeResolved}`} className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-accent/5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
                <ListChecks className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">Practice</p>
                <p className="text-xs text-muted-foreground">Quiz questions</p>
              </div>
            </Link>
            <Link href={`/revision?subject=${subjectCodeResolved}`} className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-accent/5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
                <FileText className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">Revision</p>
                <p className="text-xs text-muted-foreground">Flashcards</p>
              </div>
            </Link>
          </div>
        </section>
      </div>
    </main>
  )
}

function Metric({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-border bg-background p-2 sm:p-3">
      <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
      <p className="mt-1 text-lg font-bold sm:text-xl">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  )
}
