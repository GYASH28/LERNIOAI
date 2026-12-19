'use client'

import Link from 'next/link'
import { useState } from 'react'
import { usePracticalCompletion } from '@/components/learning/practical-completion'
import { curriculum, filterPracticals, softwareEngineeringPracticalSource, uipPracticalOutline, uipPracticalSource, type Track } from './catalogue'

export function PracticalsNotebook({ student, initialTrack, initialSemester }: {
  student: string; initialTrack: Track; initialSemester: number
}) {
  const [track, setTrack] = useState(initialTrack)
  const [semester, setSemester] = useState(initialSemester)
  const [official, setOfficial] = useState(false)
  const [status, setStatus] = useState('')
  const completion = usePracticalCompletion(student)
  const uip = uipPracticalSource(track)
  const software = softwareEngineeringPracticalSource(track)
  const visible = filterPracticals(track, semester)
  function toggle(id: string) {
    setStatus(completion.toggle(id) ? '' : 'This browser did not save your progress.')
  }
  return <main className="mx-auto max-w-5xl space-y-6 px-4 py-7 sm:px-8">
    <header className="border-y-2 border-primary py-6">
      <p className="folio">Workshop / Lab record</p>
      <h1 className="mt-3">Practical notebook</h1>
      <p className="mt-3 max-w-xl text-muted-foreground">Try an experiment, record what happened, then compare your result. Completion stays on this browser.</p>
    </header>
    <div className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-sm font-semibold">Programme
        <select className="min-h-11 rounded-md border bg-card px-2" value={track} onChange={e => setTrack(e.target.value === 'DCIOT' ? 'DCIOT' : 'DCOMP')}>
          <option value="DCOMP">Computer Engineering</option><option value="DCIOT">Computer Engineering &amp; IoT</option>
        </select>
      </label>
      <label className="grid gap-1 text-sm font-semibold">Semester<select className="min-h-11 rounded-md border bg-card px-2" value={semester} onChange={e => setSemester(Number(e.target.value))}>{[1,2,3,4,5,6].map(n => <option value={n} key={n}>{n}</option>)}</select></label>
      <div aria-label="Practical source" role="group" className="flex flex-wrap gap-2">
        <button className="min-h-11 rounded-md border px-3 aria-pressed:bg-primary aria-pressed:text-primary-foreground" aria-pressed={!official} onClick={() => setOfficial(false)}>Lernio practicals</button>
        <button className="min-h-11 rounded-md border px-3 aria-pressed:bg-primary aria-pressed:text-primary-foreground" aria-pressed={official} onClick={() => setOfficial(true)}>Official sources</button>
      </div>
    </div>
    {official ? <section className="space-y-3 border-y py-6">
      <h2 className="text-xl font-bold">CWIT R23 curriculum</h2>
      <p>No individual college practical manuals have been verified for this catalogue. The Lernio activities are independent practice, not college-issued lab manuals.</p>
      <a href={curriculum[track]} className="font-semibold text-primary underline">Open the official curriculum PDF</a>
      {semester === 3 && <section className="space-y-3 rounded-lg border p-4" aria-labelledby="uip-practical-outline">
        <h3 id="uip-practical-outline" className="font-semibold">User Interface Programming practical outline</h3>
        <p className="text-sm text-muted-foreground">14 activities paraphrased from the CWIT course outline ({uip.code}, PDF {uip.pages}). These links open Lernio notes, not college manuals.</p>
        <a href={uip.url} className="inline-flex min-h-11 items-center font-semibold text-primary underline">Open PDF at the UIP practical list</a>
        <ol className="list-decimal space-y-2 pl-5">
          {uipPracticalOutline.map(item => <li key={item.title}>
            <Link href={`/materials/lesson/${uip.code}/${item.lesson}`} className="text-sm underline">{item.title}</Link>
            <span className="ml-2 text-xs text-muted-foreground">Unit {item.unit}</span>
          </li>)}
        </ol>
      </section>}
      {semester === 5 && <section className="space-y-3 rounded-lg border p-4" aria-labelledby="se-practical-outline">
        <h3 id="se-practical-outline" className="font-semibold">Software Engineering practical outline</h3>
        <p className="text-sm text-muted-foreground">{software.titles.length} activities paraphrased from the CWIT course outline ({software.code}, PDF {software.pages}), not college-issued instruction sheets.</p>
        <a href={software.url} className="inline-flex min-h-11 items-center font-semibold text-primary underline">Open PDF at the Software Engineering practical list</a>
        <ol className="list-decimal space-y-2 pl-5">{software.titles.map(title => <li key={title}>{title}</li>)}</ol>
      </section>}
    </section> : <section className="space-y-3" aria-label="Lernio practicals">
      <p className="text-sm font-semibold" aria-live="polite">{visible.filter(item => completion.isComplete(item.id)).length} of {visible.length} complete · Lernio starter catalogue</p>
      {status && <p role="status">{status}</p>}
      {visible.length === 0 && <p>No curated practicals yet for this selection.</p>}
      {visible.map((item, i) => <article key={item.id} className="space-y-3 border-y bg-card p-5">
        <p className="folio">Practical {String(i+1).padStart(2,'0')} / {item.subject}</p>
        <h2 className="text-xl font-bold">{item.title}</h2>
        <p className="text-sm"><strong>Tools:</strong> {item.tools}</p>
        <ol className="list-decimal space-y-2 pl-6">{item.steps.map(step => <li key={step}>{step}</li>)}</ol>
        <details className="border-t pt-3"><summary className="cursor-pointer font-semibold">Compare your result</summary><p className="mt-2">{item.result}</p></details>
        <details className="border-t pt-3"><summary className="cursor-pointer font-semibold">Viva: {item.viva[0]}</summary><p className="mt-2">{item.viva[1]}</p></details>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {item.launch && <Link className="font-semibold text-primary underline" href={item.launch}>Open experiment workspace</Link>}
          <button type="button" aria-pressed={completion.isComplete(item.id)} onClick={() => toggle(item.id)} className="ml-auto min-h-11 rounded-md border px-3 font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground">{completion.isComplete(item.id) ? 'Completed · undo' : 'Mark complete'}</button>
        </div>
      </article>)}
    </section>}
  </main>
}
