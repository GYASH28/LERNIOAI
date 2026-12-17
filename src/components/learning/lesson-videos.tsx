'use client'

import { WorkedVideo } from './worked-video'
import { useState } from 'react'
import { ExternalLink, Film, Globe2, Languages, Search, ShieldCheck } from 'lucide-react'
import type { Lesson, SubjectNotes } from '@/lib/curriculum/lesson-notes-loader'
import type { WorkedExample } from './worked-examples'
import type { findMaterialVideo } from '@/features/learning/server/material-video'
import { canonicalizeYouTubeUrl } from '@/lib/resources/lesson-resource-policy'
import { LessonVideoPlayer } from '@/features/learning/components/lesson/lesson-video-player'
import { YouTubePlayer } from './youtube-player-lazy'

export function lessonVideoSearchHref(
  lessonTitle: string,
  subjectName: string,
  language: 'en' | 'hi' | 'hinglish',
): string {
  const suffix =
    language === 'hi' ? 'हिंदी में lecture' :
    language === 'hinglish' ? 'Hinglish explained with examples' :
    'English tutorial explained examples'
  const query = [lessonTitle, subjectName, suffix].join(' ').trim()
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
}

export function LessonVideos({
  subject,
  lesson,
  studentId,
  example,
  reviewedVideo,
}: {
  subject: SubjectNotes
  lesson: Lesson
  studentId: string
  example: WorkedExample | null
  reviewedVideo?: Awaited<ReturnType<typeof findMaterialVideo>>
}) {
  const [url,setUrl] = useState('')
  const [error,setError] = useState(false)
  return (
    <div className="space-y-5">
      {!url && example && <WorkedVideo key={lesson.slug} studentId={studentId} example={example} slug={lesson.slug}/>}
      {reviewedVideo && !url ? (
        <section className="space-y-3">
          <p className="flex items-center gap-2 text-sm text-primary"><ShieldCheck size={18}/> Curriculum reviewed</p>
          <h2 className="text-xl font-semibold">{reviewedVideo.title}</h2>
          <LessonVideoPlayer {...reviewedVideo}/>
          {reviewedVideo.url && <a className="inline-block text-primary underline" href={reviewedVideo.url} target="_blank" rel="noopener noreferrer">Open on YouTube</a>}
        </section>
      ) : url ? (
        <section>
          <YouTubePlayer key={url} url={url} title={'Personal video · '+lesson.title}/>
          <button className="mt-3 text-sm underline" onClick={()=>setUrl('')}>Close personal video</button>
        </section>
      ) : !example && <p className="text-sm text-muted-foreground">No video is attached yet. Use a teacher’s link or search for a lecture below.</p>}
      <form className="space-y-3 rounded-xl border p-4" onSubmit={event=>{
        event.preventDefault()
        const source=canonicalizeYouTubeUrl(String(new FormData(event.currentTarget).get('video')))
        if (!source?.videoId || source.videoId.length!==11) {setError(true);return}
        setError(false)
        setUrl('https://www.youtube.com/watch?v='+source.videoId)
      }}>
        <label htmlFor="personal-video" className="flex items-center gap-2 font-semibold"><Film size={18}/> Study with a YouTube video</label>
        <p className="text-sm text-muted-foreground">Paste a single video link from your teacher or a search below. Personal videos stay in this tab and are unreviewed.</p>
        <div className="flex flex-wrap gap-2">
          <input id="personal-video" name="video" required className="min-w-0 w-full flex-1 basis-48 border bg-background p-3 text-sm" placeholder="https://youtu.be/…" onChange={()=>setError(false)}/>
          <button className="start-study">Load video</button>
        </div>
        {error && <p role="alert">Use a direct YouTube video link, not a playlist or search page.</p>}
      </form>
      <h3 className="font-semibold">Search YouTube for {lesson.title}</h3>
      <div className="grid gap-3 sm:grid-cols-3">
        {([
          { language: 'hinglish' as const, label: 'Hinglish', detail: 'Easy explanations & examples', icon: Languages },
          { language: 'hi' as const, label: 'Hindi', detail: 'Hindi-language lessons', icon: Languages },
          { language: 'en' as const, label: 'English', detail: 'Concepts & practical demos', icon: Globe2 },
        ]).map((item) => (
          <a
            key={item.language}
            href={lessonVideoSearchHref(lesson.title, subject.subjectName, item.language)}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-start gap-3 rounded-xl border border-border bg-card p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm"
          >
            <div className="rounded-lg bg-primary/10 p-2 text-primary"><item.icon className="h-4 w-4" /></div>
            <div className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                {item.label} <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
              </span>
              <span className="mt-1 block text-xs leading-5 text-muted-foreground">{item.detail}</span>
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary">
                <Search className="h-3.5 w-3.5" /> Find on YouTube
              </span>
            </div>
          </a>
        ))}
      </div>
      <section className="rounded-xl border border-border/80 bg-muted/30 p-5">
        <h3 className="text-sm font-bold">Check your understanding</h3>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {(lesson.objectives?.length ? lesson.objectives : lesson.keyConcepts.slice(0,5))
            .slice(0,6).map((objective, index) => (
              <li key={index} className="flex items-start gap-2 text-sm leading-6 text-foreground/85">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                {objective}
              </li>
            ))}
        </ul>
      </section>
    </div>
  )
}
