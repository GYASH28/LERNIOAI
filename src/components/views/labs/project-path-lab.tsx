'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { projectPath, type ProjectTask } from './project-path'

const example = [
  { id: 'A', label: 'Requirements', days: 2, after: [] },
  { id: 'B', label: 'Build', days: 4, after: ['A'] },
  { id: 'C', label: 'Test setup', days: 3, after: ['A'] },
  { id: 'D', label: 'Acceptance', days: 2, after: ['B', 'C'] },
] as const

export function ProjectPathLab() {
  const [durations, setDurations] = useState<string[]>(() => example.map(task => String(task.days)))
  const [dependency, setDependency] = useState(false)
  let result: ReturnType<typeof projectPath> | undefined
  let error: string | undefined
  try {
    const tasks: ProjectTask[] = example.map((task, i) => ({
      id: task.id, days: Number(durations[i]), after: dependency && task.id === 'C' ? ['B'] : task.after,
    }))
    result = projectPath(tasks)
  } catch (cause) {
    error = cause instanceof Error ? cause.message : 'Check the entered durations.'
  }

  return <section aria-labelledby="path-lab-title" className="space-y-5">
    <div>
      <h2 id="path-lab-title" className="text-xl font-semibold">Critical Path Bench</h2>
      <p className="text-sm text-muted-foreground">Change a task duration or dependency to see which tasks control the earliest finish. This model assumes no resource conflicts and measures days from project start.</p>
    </div>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {example.map((task, index) => <label className="grid gap-1 rounded-lg border p-3 text-sm" key={task.id}>
        {task.id} · {task.label} (days)
        <Input type="number" min={1} max={90} step={1} value={durations[index]}
          onChange={event => { const value = event.target.value; setDurations(old => old.map((day, i) => i === index ? value : day)) }} />
        <span className="text-muted-foreground">After: {(dependency && task.id === 'C' ? 'B' : task.after.join(', ')) || 'none'}</span>
      </label>)}
    </div>
    <div className="flex flex-wrap gap-4">
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={dependency} onChange={event => setDependency(event.target.checked)} />
        Make C wait for B
      </label>
      <Button variant="outline" onClick={() => { setDependency(false); setDurations(example.map(task => String(task.days))) }}>Reset example</Button>
    </div>
    <p role="status" className="font-medium">{error ?? `Earliest project finish: day ${result?.duration}.`}</p>
    {result && <div className="max-w-full overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="text-left text-muted-foreground">Schedule passes. Critical means zero slack.</caption>
        <thead><tr>{['Task', 'Earliest start', 'Earliest finish', 'Latest start', 'Latest finish', 'Slack'].map(label => <th key={label} scope="col" className="p-2">{label}</th>)}</tr></thead>
        <tbody>{result.rows.map(row => <tr key={row.id} className="border-t">
          <th scope="row" className="p-2">{row.id}</th>
          <td className="p-2">{row.start}</td><td className="p-2">{row.finish}</td>
          <td className="p-2">{row.latestStart}</td><td className="p-2">{row.latestFinish}</td>
          <td className="p-2 whitespace-nowrap">{row.slack === 0 ? '0 · Critical' : row.slack}</td>
        </tr>)}</tbody>
      </table>
    </div>}
  </section>
}
