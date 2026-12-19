import { programmeTerms } from '@/lib/curriculum/programme-courses'
import { okResponse, requireUser, withApi } from '@/lib/auth'
import { getSubjectNotes } from '@/lib/curriculum/lesson-notes-loader'
import { lessonDeckCards } from '@/lib/revision/lesson-deck'
import type { DeckSubject } from '@/lib/revision/lesson-deck-types'

export const dynamic = 'force-dynamic'

let catalog: DeckSubject[] | undefined

function getCatalog() {
  if (catalog) return catalog

  catalog = programmeTerms().flatMap(semester =>
    semester.subjects.map(subject => {
      const code = subject.officialSubjectCode
      const notes = getSubjectNotes(code)
      const units = notes?.units.map(unit => ({
        number: unit.number,
        title: unit.title,
        lessons: unit.lessons.map(lesson => ({
          slug: lesson.slug,
          title: lesson.title,
          cards: lessonDeckCards(lesson, code),
        })),
      })) ?? []
      const covered = new Set(units.map(unit => unit.number))
      for (const unit of subject.units) {
        if (!covered.has(unit.order)) units.push({ number: unit.order, title: 'Notes pending', lessons: [] })
      }
      return {
        code,
        name: subject.name,
        programme: semester.programmeCode,
        semester: semester.semesterNumber,
        units: units.sort((a, b) => a.number - b.number),
      }
    })
  )
  return catalog
}

export async function GET() {
  return withApi(async () => {
    const user = await requireUser()
    const response = okResponse({ studentId: user.id, subjects: getCatalog() })
    response.headers.set('Cache-Control', 'private, no-store')
    return response
  })
}
