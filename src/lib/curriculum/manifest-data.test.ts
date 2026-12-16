// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { getManifestSemester, getManifestSubject } from './manifest-data'
import { enhanceSubject } from './enhanced-manifest'

describe('official programme curriculum', () => {
  it('loads separate R23 COMP and CIoT semester 3 subjects', () => {
    const ciot = getManifestSubject('DCIOT', 3, 'R23CI2602')
    const comp = getManifestSubject('DCOMP', 3, 'R23CP2402')
    expect(ciot?.credits).toBe(4)
    expect(comp?.credits).toBe(4)
    expect(ciot?.officialUnits).toHaveLength(6)
    expect(getManifestSubject('DCOMP', 3, 'R23CI2602')).toBeNull()
  })
  it('does not substitute guessed assessment totals or fabricated units', () => {
    const subject = getManifestSubject('DCIOT', 3, 'R23CI2602')!
    const enhanced = enhanceSubject(subject)
    expect(enhanced.assessmentPattern).toContain('175 marks')
    expect(enhanced.units.map(unit => unit.title)).toEqual(subject.officialUnits?.map(unit => unit.title))
    expect(enhanced.units.every(unit => unit.weightage === undefined)).toBe(true)
  })
  it('loads every supported semester and rejects invalid programmes', () => {
    for (const programme of ['DCOMP','DCIOT']) {
      for (let semester = 1; semester <= 6; semester++) {
        expect(getManifestSemester(programme, semester)?.subjects.length).toBeGreaterThan(0)
      }
    }
    expect(getManifestSemester('INVALID', 3)).toBeNull()
    expect(getManifestSemester('DCIOT', 7)).toBeNull()
  })
})
