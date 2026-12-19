import type { Lesson } from '@/lib/curriculum/lesson-notes-loader'
import { createHash } from 'node:crypto'

import type { DeckCard } from './lesson-deck-types'

export function lessonDeckCards(lesson: Lesson, subjectCode: string): DeckCard[] {
  const seen = new Set<string>()
  const authored = (lesson.flashcards ?? []).filter(card => card.front?.trim() && card.back?.trim())
  const practice = (lesson.practiceQuestions ?? []).flatMap(item => {
    const answer = item.options?.[item.answer]?.trim()
    return item.question?.trim() && answer && item.explanation?.trim()
      ? [{ front: item.question, back: [answer, item.explanation].join('\n\n') }]
      : []
  })

  return (authored.length ? authored : practice).flatMap(({ front, back }) => {
    const prompt = front.trim().replace(/\s+/g, ' ').toLowerCase()
    if (seen.has(prompt)) return []
    seen.add(prompt)
    const fingerprint = createHash('sha256').update(prompt).digest('hex').slice(0, 20)
    return [{ id: [subjectCode, lesson.slug, fingerprint].join(':'), front: front.trim(), back: back.trim() }]
  })
}
