import { describe, expect, it } from 'vitest'
import { filterPracticals, notebookScope, practicals, softwareEngineeringPracticalSource, uipPracticalOutline, uipPracticalSource, type Track } from './catalogue'
describe('Lernio practical notebook', () => {
  it('offers a starter practical per semester in both programmes', () => {
    for (const track of ['DCOMP','DCIOT'] as Track[])
      for(let semester=1; semester<=6; semester++)
        expect(filterPracticals(track,semester).length).toBeGreaterThan(0)
  })
  it('starts the notebook in the current programme and valid semester', () => {
    expect(notebookScope({ departmentCode: 'CIOT', semesterNumber: 5 })).toEqual({ track: 'DCIOT', semester: 5 })
    expect(notebookScope({ departmentCode: 'COMP', semesterNumber: 7 })).toEqual({ track: 'DCOMP', semester: 1 })
    expect(notebookScope()).toEqual({ track: 'DCOMP', semester: 1 })
  })
  it('keeps the six-unit, 14-entry UIP practical outline linked to the correct PDF location', () => {
    expect(uipPracticalOutline).toHaveLength(14)
    expect([...new Set(uipPracticalOutline.map(item => item.unit))]).toEqual([1,2,3,4,5,6])
    expect(uipPracticalSource('DCOMP').url).toMatch(/#page=149$/)
    expect(uipPracticalSource('DCIOT').url).toMatch(/#page=150$/)
    expect(filterPracticals('DCIOT',3).find(item => item.id==='vb-form-boundaries')?.launch).toBe('/labs?lab=vb-form')
  })
  it('separates the official Software Engineering outlines and links independent lab practice', () => {
    expect(softwareEngineeringPracticalSource('DCOMP')).toMatchObject({ code: 'R23CP2409', titles: expect.arrayContaining(['Use a Jira board to track project work']) })
    expect(softwareEngineeringPracticalSource('DCOMP').titles).toHaveLength(8)
    expect(softwareEngineeringPracticalSource('DCIOT').titles).toHaveLength(12)
    expect(softwareEngineeringPracticalSource('DCIOT').url).toMatch(/#page=211$/)
    for (const track of ['DCOMP', 'DCIOT'] as const)
      expect(filterPracticals(track, 5).find(item => item.id === 'se-critical-path')?.launch).toBe('/labs?lab=project-path')
  })
  it('keeps programme-specific activities in the correct selection', () => {
    expect(filterPracticals('DCIOT',3).map(x=>x.id)).not.toContain('ax-zero')
    expect(filterPracticals('DCOMP',3).map(x=>x.id)).not.toContain('sensor-thresholds')
    expect(new Set(practicals.map(x=>x.id)).size).toBe(practicals.length)
  })
})
