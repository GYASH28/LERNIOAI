export type Job = { id: string; arrival: number; burst: number }
export type Policy = 'fcfs' | 'rr'
type Segment = { job: string | null; start: number; end: number }
export const exampleJobs: readonly Job[] = [
  { id: 'A', arrival: 0, burst: 5 },
  { id: 'B', arrival: 1, burst: 3 },
  { id: 'C', arrival: 3, burst: 2 },
]

export function simulateSchedule(jobs: readonly Job[], policy: Policy, quantum: number) {
  if (jobs.length < 1 || jobs.length > 8 || new Set(jobs.map(j => j.id)).size !== jobs.length ||
    jobs.some(j => !Number.isInteger(j.arrival) || j.arrival < 0 || j.arrival > 30 ||
      !Number.isInteger(j.burst) || j.burst < 1 || j.burst > 30) ||
    !Number.isInteger(quantum) || quantum < 1 || quantum > 30) {
    return null
  }
  const pending = jobs.map((job, order) => ({ ...job, order, remaining: job.burst }))
    .sort((a, b) => a.arrival - b.arrival || a.order - b.order)
  const ready: typeof pending = []
  const complete = new Map<string, number>()
  const trace: Segment[] = []
  let time = 0
  const enqueue = () => {
    while (pending.length && pending[0].arrival <= time) ready.push(pending.shift()!)
  }
  enqueue()
  while (ready.length || pending.length) {
    if (!ready.length) {
      const end = pending[0].arrival
      trace.push({ job: null, start: time, end })
      time = end
      enqueue()
    }
    const job = ready.shift()!
    const duration = policy === 'rr' ? Math.min(quantum, job.remaining) : job.remaining
    trace.push({ job: job.id, start: time, end: time + duration })
    time += duration
    job.remaining -= duration
    enqueue() // same-tick arrivals enter before the interrupted job is requeued
    if (job.remaining) ready.push(job)
    else complete.set(job.id, time)
  }
  const metrics = jobs.map(job => {
    const finish = complete.get(job.id)!
    const turnaround = finish - job.arrival
    return { ...job, finish, turnaround, waiting: turnaround - job.burst }
  })
  return { trace, metrics, averageWaiting: metrics.reduce((a, x) => a + x.waiting, 0) / metrics.length }
}
