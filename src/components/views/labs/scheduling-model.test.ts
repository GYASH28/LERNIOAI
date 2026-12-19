import { describe, expect, it } from 'vitest'
import { exampleJobs, simulateSchedule } from './scheduling-model'
describe('scheduling studio', () => {
  it('computes FCFS finish and waiting times', () => {
    const r = simulateSchedule(exampleJobs, 'fcfs', 2)
    expect(r?.metrics.map(m => [m.finish,m.waiting])).toEqual([[5,0],[8,4],[10,5]])
    expect(r?.averageWaiting).toBe(3)
  })
  it('handles round-robin arrivals and CPU idle time', () => {
    const r = simulateSchedule([{id:'A',arrival:2,burst:4},{id:'B',arrival:4,burst:1}], 'rr', 2)
    expect(r?.trace.map(s => [s.job,s.start,s.end])).toEqual([[null,0,2],['A',2,4],['B',4,5],['A',5,7]])
    expect(r?.metrics.map(m => m.waiting)).toEqual([1,0])
  })
  it('rejects invalid and fractional inputs', () => {
    expect(simulateSchedule(exampleJobs,'rr',0)).toBeNull()
    expect(simulateSchedule([{id:'A',arrival:0,burst:1.5}],'fcfs',2)).toBeNull()
  })
})
