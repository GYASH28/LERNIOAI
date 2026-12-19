export type ProjectTask = { id: string; days: number; after: readonly string[] }

/** CPM with finish-to-start edges, no lags or resource constraints. */
export function projectPath(tasks: readonly ProjectTask[]) {
  if (!tasks.length) throw new Error('Enter at least one task.')
  const map = new Map(tasks.map(task => [task.id, task]))
  if (map.size !== tasks.length) throw new Error('Task names must be unique.')
  for (const task of tasks) {
    if (!task.id.trim() || !Number.isInteger(task.days) || task.days < 1 || task.days > 90) {
      throw new Error('Every task needs a name and a duration from 1 to 90 whole days.')
    }
    if (task.after.some(id => !map.has(id))) throw new Error('A dependency refers to a task that does not exist.')
  }
  const visiting = new Set<string>()
  const earliest = new Map<string, { start: number; finish: number }>()
  const order: string[] = []
  function visit(id: string): number {
    const previous = earliest.get(id)
    if (previous) return previous.finish
    if (visiting.has(id)) throw new Error('Dependencies form a cycle. Remove one link and try again.')
    visiting.add(id)
    const task = map.get(id)!
    const start = Math.max(0, ...task.after.map(visit))
    earliest.set(id, { start, finish: start + task.days })
    visiting.delete(id)
    order.push(id)
    return start + task.days
  }
  const duration = Math.max(...tasks.map(task => visit(task.id)))
  const latest = new Map(order.map(id => [id, duration]))
  for (const id of [...order].reverse()) {
    const task = map.get(id)!
    const start = latest.get(id)! - task.days
    for (const parent of task.after) latest.set(parent, Math.min(latest.get(parent)!, start))
  }
  const rows = tasks.map(task => {
    const { start, finish } = earliest.get(task.id)!
    const latestFinish = latest.get(task.id)!
    const latestStart = latestFinish - task.days
    return { id: task.id, start, finish, latestStart, latestFinish, slack: latestStart - start }
  })
  return { duration, rows }
}
