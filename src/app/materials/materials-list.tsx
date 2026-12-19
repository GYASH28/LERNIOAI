'use client'

import { useSearchParams } from 'next/navigation'
import {
  FileText,
  Download,
  Search,
  BookOpen,
  ChevronRight,
  ArrowLeft,
  Award,
  Layers,
  Sparkles,
  ExternalLink,
  Film,
} from 'lucide-react'
import Link from 'next/link'
import { studyLink } from './study-links'
import { useLessonCompletion } from '@/components/learning/lesson-completion'

export interface MaterialLessonLink {
  slug: string
  title: string
  unitNumber: number
  unitTitle: string
  video?: string
}

export interface MaterialSubject {
  sharedFrom?: string
  code: string
  name: string
  semester: number
  credits: number
  category: string
  url: string | null
  lessons: MaterialLessonLink[]
}

export function MaterialsList({ pdfs, currentSemester, studentId }: { pdfs: MaterialSubject[]; currentSemester?: number | null; studentId?: string }) {
  const completion = useLessonCompletion(studentId)
  const params = useSearchParams()
  const search = params.get('q') ?? ''
  const semester = params.get('semester') ?? ''
  const kind = params.get('kind') ?? ''
  const selectedSubject = params.get('subject')
  function update(key: string, value: string) {
    const url = new URL(window.location.href)
    if (value) url.searchParams.set(key,value)
    else url.searchParams.delete(key)
    window.history.replaceState(null,'',url)
  }
  const query = search.trim().toLowerCase()
  const videosOnly = kind === 'videos'
  const catalog = videosOnly
    ? pdfs.map(p => ({ ...p, lessons: p.lessons.filter(l => l.video) }))
    : pdfs
  const matchesLesson = (lesson: MaterialLessonLink) =>
    [lesson.title, lesson.video].some(text => text?.toLowerCase().includes(query))
  const filtered = catalog.filter(p =>
    (!semester || String(p.semester) === semester) &&
    ((kind !== 'notes' && !videosOnly) || p.lessons.length > 0) &&
    (kind !== 'pdf' || p.url) &&
    ([p.name, p.code].some(v => v.toLowerCase().includes(query)) ||
      p.lessons.some(matchesLesson))
  )
  const back = new URLSearchParams(params)
  back.delete('subject')
  const subject = catalog.find(p => p.code === selectedSubject)
  if (subject && (!videosOnly || subject.lessons.length)) {
    const lessonCount = subject.lessons.length
    const hasDetailedNotes = lessonCount > 0
    const byUnit = subject.lessons.reduce<Record<number, { title: string; lessons: MaterialLessonLink[] }>>(
      (groups, entry) => {
        if (!groups[entry.unitNumber]) groups[entry.unitNumber] = { title: entry.unitTitle, lessons: [] }
        groups[entry.unitNumber].lessons.push(entry)
        return groups
      }, {},
    )

    return (
      <div className="materials-detail">
        {/* Back link */}
        <Link
          href={back.size ? '/materials?' + back.toString() : '/materials'}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to all subjects
        </Link>

        {/* Hero header */}
        <div className="materials-detail__hero">
          <div className="materials-detail__hero-content">
            <div className="materials-detail__icon">
              <BookOpen className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h1 className="materials-detail__title">{subject.name}</h1>
              <div className="materials-detail__meta">
                <span className="materials-detail__meta-item">
                  <FileText className="h-3 w-3" />
                  {subject.code}
                </span>
                <span className="materials-detail__meta-item">
                  <Layers className="h-3 w-3" />
                  Semester {subject.semester}
                </span>
                <span className="materials-detail__meta-item">
                  <Award className="h-3 w-3" />
                  {subject.credits} credits
                </span>
                <span className="materials-detail__meta-item">
                  <BookOpen className="h-3 w-3" />
                  {lessonCount} {lessonCount === 1 ? 'lesson' : 'lessons'}
                </span>
                {hasDetailedNotes && (
                  <span className="materials-detail__meta-item materials-detail__meta-item--interactive">
                    <Sparkles className="h-3 w-3" />
                    Interactive lessons
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {subject.sharedFrom && <p className="mt-4 text-sm text-muted-foreground">
          Shared study notes from {subject.sharedFrom}. Unit order may differ from your programme.
        </p>}
        {subject.lessons.some(item => item.video) && (
          <div className="format-strip w-fit my-5" role="group" aria-label="Subject formats">
            <button aria-pressed={!videosOnly} onClick={() => update('kind','')}>All lessons</button>
            <button aria-pressed={videosOnly} onClick={() => update('kind','videos')}>Video examples</button>
          </div>
        )}

        {/* Detailed lesson notes — only render routes that actually exist. */}
        <div className="materials-section">
          <div className="materials-section__header">
            <div className="materials-section__icon">
              <BookOpen className="h-4 w-4" />
            </div>
            <h3 className="materials-section__title">
              {videosOnly ? 'Video examples by unit' : hasDetailedNotes ? 'Lessons by unit' : 'Study Resource'}
            </h3>
          </div>
          <div className="materials-section__body">
            {hasDetailedNotes ? (
              Object.entries(byUnit).map(([number, group]) => (
                <section key={number} className="space-y-2 rounded-xl border border-border/75 bg-card p-3 sm:p-4">
                  <div className="flex items-start gap-3 px-2 pb-2">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">{number}</span>
                    <div>
                      <h4 className="font-semibold leading-6">{group.title}</h4>
                      <p className="text-xs text-muted-foreground">{group.lessons.length} {group.lessons.length === 1 ? 'lesson' : 'lessons'} · {videosOnly ? 'Worked examples' : 'Notes and revision'}</p>
                    </div>
                  </div>
                  {group.lessons.map((lesson, index) => (
                    <div key={lesson.slug} className="lesson-access">
                    <Link href={studyLink(`/materials/lesson/${subject.code}/${lesson.slug}`, params, videosOnly ? 'videos' : 'read')}
                      prefetch={false} className="materials-lesson rounded-lg border border-transparent transition hover:border-primary/20 hover:bg-primary/5">
                      <span className="materials-lesson__number">{index + 1}</span>
                      <div className="materials-lesson__info">
                        <p className="materials-lesson__title">{lesson.title}</p>
                        <p className="materials-lesson__hint">{videosOnly ? lesson.video + ' · 24s' : 'Read · Slides · Revise'}</p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </Link>
                    {lesson.video && !videosOnly && (
                      <Link className="watch-lesson" prefetch={false} href={studyLink(`/materials/lesson/${subject.code}/${lesson.slug}`, params, 'videos')}
                        aria-label={'Watch ' + lesson.video}>
                        <Film size={16}/> Watch · 24s
                      </Link>
                    )}
                    </div>
                  ))}
                </section>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-muted/30 p-5">
                <p className="text-sm font-semibold text-foreground">PDF study guide available</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Open the guide below to study this subject offline.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Quick actions grid */}
        <div className="grid gap-3 sm:grid-cols-2">
          {/* Download PDF when a real PDF exists. */}
          {subject.url ? (
            <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-card p-3">
              <a href={subject.url} target="_blank" rel="noopener noreferrer"
                className="materials-download border-none p-2 transition-colors hover:bg-muted/40">
                <div className="materials-download__icon"><FileText className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <p className="materials-download__title">Read study guide</p>
                  <p className="materials-download__hint">Open full PDF in your browser</p>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
              </a>
              <a href={subject.url} download
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-muted/30 px-3 text-xs font-semibold transition hover:border-primary/40">
                <Download className="h-4 w-4" /> Download PDF
              </a>
            </div>
          ) : (
            <div className="materials-download" aria-label="Interactive notes available">
              <div className="materials-download__icon">
                <BookOpen className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="materials-download__title">Interactive notes available</p>
                <p className="materials-download__hint">Use the detailed lessons above</p>
              </div>
              <Sparkles className="h-4 w-4 text-primary shrink-0" />
            </div>
          )}

          {hasDetailedNotes && (
            <Link href={'/revision?subject=' + encodeURIComponent(subject.code)} className="materials-download">
              <div className="materials-download__icon"><Layers className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1">
                <p className="materials-download__title">Review flashcards</p>
                <p className="materials-download__hint">Study the {subject.code} deck</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </Link>
          )}
          {/* Practice Quiz */}
          <Link
            href={`/practice?subject=${encodeURIComponent(subject.code)}`}
            className="materials-download"
            style={{ background: 'linear-gradient(135deg, color-mix(in oklch, #10b981 5%, var(--surface-1)), var(--surface-1))' }}
          >
            <div className="materials-download__icon" style={{ background: 'color-mix(in oklch, #10b981 12%, transparent)', color: '#059669' }}>
              <Award className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="materials-download__title">Practise this subject</p>
              <p className="materials-download__hint">Open questions for {subject.code}</p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
          </Link>
        </div>

        <a
          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(subject.name + ' diploma lecture tutorial Hindi English')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 transition hover:border-primary/40 hover:bg-primary/5"
        >
          <span className="rounded-lg bg-primary/10 p-2 text-primary"><Film className="h-5 w-5" /></span>
          <span className="flex-1">
            <span className="block text-sm font-semibold">Find subject video lessons</span>
            <span className="block text-xs text-muted-foreground">
              Search YouTube · External results are not yet reviewed by Lernio
            </span>
          </span>
          <ExternalLink className="h-4 w-4 text-muted-foreground" />
        </a>

        {/* Subject page link removed — Materials is now independent from Learn */}
      </div>
    )
  }

  return (
    <section className="catalog" aria-label="Study library">
      <div className="catalog-heading">
        <div><p className="folio">Library · CWIT R23</p><h1>Study materials</h1></div>
        <div className="format-strip" role="group" aria-label="Browse formats">
          {[['','All'],['notes','Notes'],['videos','Videos'],['pdf','PDFs']].map(([key,label])=>
            <button type="button" key={key} aria-pressed={kind===key} onClick={()=>update('kind',key)}>{label}</button>)}
        </div>
      </div>
      <div className="library-tools">
        <label className="relative">
          <Search size={18} className="absolute left-3 top-4 text-muted-foreground"/>
          <input type="search" aria-label="Search subjects and lessons" placeholder="Subject, code or lesson" value={search} onChange={e=>update('q',e.target.value)}/>
        </label>
        <select aria-label="Semester" value={semester} onChange={e=>update('semester',e.target.value)}>
          <option value="">All semesters</option>
          {Array.from(new Set(pdfs.map(p=>p.semester))).map(n=><option key={n} value={n}>Semester {n}</option>)}
        </select>
        <select aria-label="Format" value={kind} onChange={e=>update('kind',e.target.value)}>
          <option value="">All formats</option><option value="notes">Interactive notes</option><option value="pdf">PDF guides</option><option value="videos">Video examples</option>
        </select>
      </div>
      <div className="my-6 flex flex-wrap items-center justify-between gap-2">
        <p role="status">{filtered.length} {filtered.length===1?'subject':'subjects'}</p>
        {currentSemester && <button className="min-h-11 font-semibold text-primary underline" aria-pressed={semester === String(currentSemester)}
          onClick={() => update('semester', semester === String(currentSemester) ? '' : String(currentSemester))}>
          My semester · {currentSemester}
        </button>}
        {(search || semester || kind) && <Link href="/materials" className="text-primary underline">Clear filters</Link>}
      </div>
      {!filtered.length && <p>Try a shorter keyword or clear the semester and format filters.</p>}
      {Array.from(new Set(filtered.map(p=>p.semester))).map(n=>
        <section key={n} className="catalog-term">
          <h2 className="term-heading">Semester <span>{String(n).padStart(2,'0')}</span></h2>
          {filtered.filter(p=>p.semester===n).map(p=>{
            const target = new URLSearchParams(params)
            target.set('subject',p.code)
            return <div key={p.code} className="library-row">
              <Link className="subject-line" href={'/materials?'+target.toString()} prefetch={false}>
                <span className="font-mono text-xs text-muted-foreground">{p.code}</span>
                <strong>{p.name}{!videosOnly && p.lessons.some(l => completion.isComplete(p.code, l.slug)) && <span className="ml-2 text-xs font-normal text-primary">{p.lessons.filter(l => completion.isComplete(p.code, l.slug)).length} complete</span>}</strong>
                <span className="text-sm text-muted-foreground">{p.lessons.length ? p.lessons.length + (videosOnly ? ' video' : ' lesson') + (p.lessons.length === 1 ? '' : 's'):'Guide only'}</span>
                <ChevronRight size={18}/>
              </Link>
              {p.url && <a className="pdf-link" href={p.url} download aria-label={'Download '+p.name+' PDF'}><Download size={16}/> PDF</a>}
              {query && p.lessons.filter(matchesLesson).map(l=>
                <Link key={l.slug} className="block py-3 text-sm text-primary underline" href={studyLink('/materials/lesson/'+p.code+'/'+l.slug, params, videosOnly ? 'videos' : 'read')} prefetch={false}>Unit {l.unitNumber} · {l.title}{videosOnly && ' · '+l.video}</Link>)}
            </div>
          })}
        </section>)}
    </section>
  )
}
