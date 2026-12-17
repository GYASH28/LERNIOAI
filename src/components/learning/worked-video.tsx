'use client'

import { useRef, useState } from 'react'
import examples from './examples.json'

export function WorkedVideo({code, slug}: {code:string;slug:string}) {
  const ref = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  if (!['R23CP2402','R23CI2602'].includes(code) || !Object.hasOwn(examples,slug)) return null
  const example = examples[slug as keyof typeof examples]
  return (
    <section className="space-y-3">
      <p className="folio">Lernio example / 24 seconds</p>
      <h2 className="text-xl font-semibold">{example.title}</h2>
      <video ref={ref} preload="metadata" controls playsInline className="aspect-video w-full rounded-lg bg-black"
        aria-label={example.title+' · Silent video with on-screen explanations'} src={'/study/'+slug+'.mp4'}
        onError={()=>setFailed(true)}/>
      {failed && <p role="alert">Video unavailable. Read the steps below.</p>}
      <details open={failed} className="rounded-lg border p-3 text-sm">
        <summary>Transcript and chapter links</summary>
        {example.steps.map((step,index)=>(
          <button key={index} type="button" disabled={failed} onClick={()=>{
            if (!ref.current) return
            ref.current.currentTime=index*6
            ref.current.focus()
          }} className="mt-3 flex w-full gap-3 border-t pt-3 text-left leading-6">
            <span className="font-mono text-primary">0:{String(index*6).padStart(2,'0')}</span>
            {step}
          </button>
        ))}
      </details>
    </section>
  )
}
