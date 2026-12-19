export interface DeckCard {
  id: string
  front: string
  back: string
}

export interface DeckLesson {
  slug: string
  title: string
  cards: DeckCard[]
}

export interface DeckSubject {
  code: string
  name: string
  semester: number
  programme: string
  units: { number: number; title: string; lessons: DeckLesson[] }[]
}

export function lessonDeckHref(subjectCode: string, lessonSlug: string) {
  return '/materials/lesson/' + encodeURIComponent(subjectCode) + '/' + encodeURIComponent(lessonSlug)
}
