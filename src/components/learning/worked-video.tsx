'use client'

import { useCallback, useRef, useState } from 'react'
import type { WorkedExample } from './worked-examples'

function timestamp(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
}

export function WorkedVideo({ example, slug, studentId }: {
  example: WorkedExample
  slug: string
  studentId: string
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  const [resumed, setResumed] = useState(0)
  const [chapter, setChapter] = useState(0)
  const [answer, setAnswer] = useState<number | null>(null)
  const { check } = example
  const key = JSON.stringify(['lernio.video.v1', studentId, example.subject, slug])
  const lastSaved = useRef(-1)

  function savePosition(video: HTMLVideoElement) {
    if (!video.readyState) return
    setChapter(Math.min(example.steps.length - 1, Math.floor(video.currentTime / 6)))
    const seconds = video.ended || video.currentTime >= video.duration - 0.5 ? 0 : Math.floor(video.currentTime)
    if (seconds === lastSaved.current) return
    lastSaved.current = seconds
    try {
      if (seconds) localStorage.setItem(key, String(seconds))
      else localStorage.removeItem(key)
    } catch {
      // Playback still works if the browser blocks storage.
    }
  }

  const restorePosition = useCallback((video: HTMLVideoElement) => {
    if (!video.paused || video.currentTime > 0 || lastSaved.current !== -1) return
    try {
      const seconds = Number(localStorage.getItem(key))
      if (seconds > 0 && seconds < video.duration - 0.5) {
        video.currentTime = seconds
        setResumed(seconds)
      }
    } catch {
      // Storage is optional.
    }
  }, [key])

  // Browsers can load metadata before React hydrates a direct lesson link.
  const attach = useCallback((video: HTMLVideoElement | null) => {
    ref.current = video
    if (video?.readyState) restorePosition(video)
    if (video?.error) setFailed(true)
  }, [restorePosition])

  function seek(seconds: number) {
    if (!ref.current) return
    ref.current.currentTime = seconds
    savePosition(ref.current)
    setResumed(0)
    ref.current.focus()
  }

  return (
    <section className="worked-example space-y-3">
      <div className="worked-player">
      <p className="folio">Lernio example / {example.steps.length * 6} seconds</p>
      <h2 className="text-xl font-semibold">{example.title}</h2>
      <video ref={attach} preload="metadata" controls playsInline className="aspect-video w-full rounded-lg bg-black"
        aria-label={example.title + ' · Silent video with on-screen explanations'} src={'/study/' + slug + '.mp4'}
        onLoadedMetadata={event => restorePosition(event.currentTarget)}
        onTimeUpdate={event => savePosition(event.currentTarget)}
        onSeeked={event => savePosition(event.currentTarget)}
        onEnded={event => { savePosition(event.currentTarget); setResumed(0) }}
        onError={() => setFailed(true)} />
      <div className="worked-caption">
        <span>{chapter+1} / {example.steps.length}</span>
        <p>{example.steps[chapter]}</p>
      </div>
      {failed ? <p role="alert">Video unavailable. Read the steps below.</p> : resumed > 0 && (
        <p className="flex flex-wrap items-center justify-between gap-2 text-sm" role="status">
          Resumed at {timestamp(resumed)} on this browser
          <button type="button" className="min-h-10 text-primary underline" onClick={() => seek(0)}>Start over</button>
        </p>
      )}
      <details open={failed} className="rounded-lg border p-3 text-sm">
        <summary>Transcript and chapter links</summary>
        {example.steps.map((step, index) => (
          <button key={index} type="button" disabled={failed} onClick={() => seek(index * 6)}
            aria-current={chapter === index ? 'step' : undefined}
            className="mt-3 flex w-full gap-3 border-t pt-3 text-left leading-6">
            <span className="font-mono text-primary">{timestamp(index * 6)}</span>
            {step}
          </button>
        ))}
      </details>
      </div>
      <fieldset className="min-w-0 space-y-3 border-l-4 border-primary bg-muted/40 p-4">
        <legend className="folio px-1">Try it yourself</legend>
        <p className="font-semibold">{check.prompt}</p>
        <div className="flex flex-wrap gap-2">
          {check.options.map((option, index) => (
            <button type="button" key={option} aria-pressed={answer === index} onClick={() => setAnswer(index)}
              className="min-h-11 rounded-md border bg-card px-4 py-2 text-left text-sm hover:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">
              {option}
            </button>
          ))}
        </div>
        <div role="status" className="text-sm leading-6">
          {answer !== null && (answer === check.answer
            ? <p><strong>Correct.</strong> {check.explanation}</p>
            : <p>Try again. {check.explanation}</p>)}
        </div>
      </fieldset>
    </section>
  )
}
