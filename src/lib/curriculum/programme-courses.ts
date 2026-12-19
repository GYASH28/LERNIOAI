import 'server-only'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

interface ProgrammeTerm {
  programmeCode: string
  semesterNumber: number
  subjects: {
    officialSubjectCode: string
    name: string
    category: string
    credits: number
    assessment: { totalMarks: number }
    outcomes: { text: string; verificationStatus: string }[]
    units: { order: number }[]
  }[]
}

export function studyProgramme(department?: string | null) {
  return department === 'CIOT' || department === 'DCIOT' ? 'DCIOT' : 'DCOMP'
}

let terms: ProgrammeTerm[] | undefined

export function programmeTerms(): ProgrammeTerm[] {
  if (terms) return terms
  const root = join(process.cwd(), 'content', 'curriculum', 'cwit-r23')
  terms = ['comp', 'ciot'].flatMap(department => {
    const directory = join(root, department)
    return readdirSync(directory).filter(name => /^semester-[1-6]\.json$/.test(name)).map(name =>
      JSON.parse(readFileSync(join(directory, name), 'utf8')) as ProgrammeTerm)
  })
  return terms
}

export function coursePlacement(code: string) {
  for (const term of programmeTerms()) {
    const subject = term.subjects.find(item => item.officialSubjectCode === code)
    if (subject) return { semester: term.semesterNumber, credits: subject.credits }
  }
}
