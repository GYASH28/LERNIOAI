// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { ProjectPathLab } from './project-path-lab'
import { projectPath } from './project-path'

afterEach(cleanup)

describe('Critical Path Bench', () => {
  it('handles dependent, disconnected and tied tasks in any display order', () => {
    const result = projectPath([
      { id: 'D', days: 2, after: ['B', 'C'] },
      { id: 'B', days: 4, after: ['A'] },
      { id: 'C', days: 4, after: ['A'] },
      { id: 'E', days: 5, after: [] },
      { id: 'A', days: 2, after: [] },
    ])
    expect(result.duration).toBe(8)
    expect(result.rows.map(row => row.slack)).toEqual([0, 0, 0, 3, 0])
    expect(result.rows[0]).toMatchObject({ start: 6, finish: 8, latestStart: 6, latestFinish: 8 })
  })

  it('rejects cycles, invalid durations and missing dependencies', () => {
    expect(() => projectPath([{ id: 'A', days: 1, after: ['A'] }])).toThrow(/cycle/)
    expect(() => projectPath([{ id: 'A', days: 1, after: ['B'] }])).toThrow(/does not exist/)
    expect(() => projectPath([{ id: 'A', days: 2.1, after: [] }])).toThrow(/whole days/)
  })

  it('recalculates the rendered output from controls and resets', () => {
    render(<ProjectPathLab />)
    expect(screen.getByRole('status').textContent).toContain('day 8')
    const c = within(screen.getByRole('row', { name: /^C / }))
    expect(c.getByRole('cell', { name: '1' })).toBeTruthy()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Make C wait for B' }))
    expect(screen.getByRole('status').textContent).toContain('day 11')
    fireEvent.click(screen.getByRole('button', { name: 'Reset example' }))
    const input = screen.getByRole('spinbutton', { name: /C · Test setup/ })
    fireEvent.change(input, { target: { value: '5' } })
    expect(screen.getByRole('status').textContent).toContain('day 9')
    fireEvent.change(input, { target: { value: '' } })
    expect(screen.getByRole('status').textContent).toContain('whole days')
    expect(screen.queryByRole('table')).toBeNull()
  })
})
