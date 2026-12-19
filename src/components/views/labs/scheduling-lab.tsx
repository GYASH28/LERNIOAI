'use client'
import { useState } from 'react'
import { exampleJobs, simulateSchedule, type Policy } from './scheduling-model'

export function SchedulingLab() {
  const [jobs, setJobs] = useState(exampleJobs)
  const [policy, setPolicy] = useState<Policy>('fcfs')
  const [quantum, setQuantum] = useState(2)
  const outcome = simulateSchedule(jobs, policy, quantum)
  return <section className="space-y-5 border-t-2 border-primary bg-card p-4 sm:p-6" aria-label="CPU scheduling simulator">
    <p className="folio">Operating systems / Experiment 04</p>
    <h3 className="text-2xl font-bold">Who runs next?</h3>
    <p className="max-w-prose text-muted-foreground">Enter arrival and burst times for three jobs. In round robin, ready jobs get a turn of up to one quantum, then unfinished jobs join the back of the queue. This model ignores context-switch overhead.</p>
    <div className="flex flex-wrap items-end gap-4">
      <label className="grid gap-1 text-sm">Scheduling policy<select className="min-h-11 rounded border bg-background px-2" value={policy} onChange={e => setPolicy(e.target.value === 'rr' ? 'rr' : 'fcfs')}><option value="fcfs">First come, first served</option><option value="rr">Round robin</option></select></label>
      {policy === 'rr' && <label className="grid gap-1 text-sm">Quantum<input className="min-h-11 w-24 rounded border bg-background px-2" type="number" min={1} max={30} value={quantum || ''} onChange={e => setQuantum(Number(e.target.value))}/></label>}
      <button className="min-h-11 rounded border px-3 font-semibold" onClick={() => {setJobs(exampleJobs);setPolicy('fcfs');setQuantum(2)}}>Reset inputs</button>
    </div>
    <div className="grid gap-2 sm:grid-cols-3">
      {jobs.map(job => <fieldset key={job.id} className="grid grid-cols-2 gap-2 border p-2"><legend className="px-1 font-semibold">Job {job.id}</legend>
        {(['arrival','burst'] as const).map(name => <label key={name} className="grid min-w-0 gap-1 text-sm capitalize">{name}<input className="min-h-11 w-full rounded border bg-background px-2" type="number" min={name==='arrival'?0:1} max={30} value={Number.isNaN(job[name]) ? '' : job[name]} onChange={e => { const next = e.target.valueAsNumber;setJobs(current => current.map(x => x.id===job.id ? {...x,[name]:next} : x)) }}/></label>)}
      </fieldset>)}
    </div>
    {!outcome ? <p role="status">Use whole numbers from 0–30 for arrivals and 1–30 for bursts and quantum.</p> : <>
      <div aria-label="Execution trace" className="flex flex-wrap gap-2 border-y py-3">
        {outcome.trace.map(seg => <span key={seg.start} className="border bg-muted px-2 py-1 font-mono text-sm">{seg.job ?? 'Idle'} · {seg.start}–{seg.end}</span>)}
      </div>
      <p role="status" className="font-semibold">Mean waiting: {outcome.averageWaiting.toFixed(2)} time units.</p>
      <div className="overflow-x-auto"><table className="w-full border-collapse text-left text-sm"><caption className="sr-only">Completion, turnaround and waiting times by job</caption><thead><tr><th scope="col">Job</th><th scope="col">Finish</th><th scope="col">Turnaround</th><th scope="col">Waiting</th></tr></thead><tbody>{outcome.metrics.map(x => <tr key={x.id} className="border-t"><th scope="row" className="py-2">{x.id}</th><td>{x.finish}</td><td>{x.turnaround}</td><td>{x.waiting}</td></tr>)}</tbody></table></div>
      <details className="border-t pt-3"><summary className="cursor-pointer font-semibold">Check the worked example</summary><p className="mt-2">With the original input, FCFS finishes A, B and C at 5, 8 and 10. Waiting equals finish minus arrival minus burst. Change the quantum and compare who gets CPU time before A finishes.</p></details>
    </>}
  </section>
}
