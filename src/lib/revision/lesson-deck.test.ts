import { describe, expect, it } from 'vitest'
import { findLessonBySlug } from '@/lib/curriculum/lesson-notes-loader'
import { lessonDeckCards } from './lesson-deck'
import { lessonDeckHref } from './lesson-deck-types'
import { deckStorageKey, emptyDeck, rateDeckCard, readDeck } from './lesson-deck-storage'

describe('lesson revision cards', () => {
  const lesson = findLessonBySlug('R23CI2609', 'iot-layered-communication')!.lesson

  it('uses the exact lesson, with independent cards for identical notes in different subjects', () => {
    const [card] = lessonDeckCards(lesson, 'R23CI2609')
    expect(card.front).toContain('ordered stream')
    expect(card.back).toContain('TCP delivers bytes in order')
    expect(lessonDeckHref('R23CI2609', lesson.slug)).toBe('/materials/lesson/R23CI2609/iot-layered-communication')
    expect(lessonDeckCards(lesson, 'R23CP3405')[0].id).not.toBe(card.id)
    expect(lessonDeckCards({ ...lesson, flashcards: [{ front: 'Other question?', back: 'Other answer' }, ...lesson.flashcards!] }, 'R23CI2609')[1].id).toBe(card.id)
  })

  it('uses explained practice only when no authored cards are available', () => {
    const cards = lessonDeckCards({ ...lesson, flashcards: [] }, 'R23CI2609')
    expect(cards).toHaveLength(1)
    expect(cards[0].back).toMatch(/^TCP\n\nTCP delivers/)
    expect(lessonDeckCards({
      ...lesson, flashcards: [], practiceQuestions: [{ question: 'Missing answer', options: ['One'], answer: 3, explanation: 'Explain' }],
    }, 'R23CI2609')).toEqual([])
  })

  it('resumes an account’s saved selection without exposing it to another account', () => {
    const saved = emptyDeck()
    const card = { id: 'personal:123', front: 'Which protocol?', back: 'TCP', subjectCode: 'R23CI2609', lessonSlug: lesson.slug }
    saved.cards.push(card)
    saved.selection = { semester: '5', subject: 'R23CI2609', unit: '4', mode: 'personal', cardId: card.id, revealed: true }
    const browser = new Map([[deckStorageKey('student-one'), JSON.stringify(saved)], [deckStorageKey('bad'), '{"cards":false}']])
    const storage = { getItem: (key: string) => browser.get(key) ?? null }
    expect(readDeck(storage, deckStorageKey('student-one'))).toEqual(saved)
    expect(readDeck(storage, deckStorageKey('student-two'))).toEqual(emptyDeck())
    expect(readDeck(storage, deckStorageKey('bad'))).toEqual(emptyDeck())
  })

  it('schedules a missed card tomorrow and grows the interval on successful recall', () => {
    const now = +new Date(2026, 11, 18, 9, 30)
    const missed = rateDeckCard(undefined, 1, now)
    expect(missed).toEqual({ easeFactor: 2.3, intervalDays: 1, dueAt: +new Date(2026, 11, 19, 9, 30) })
    const good = rateDeckCard(missed, 4, missed.dueAt)
    expect(good.intervalDays).toBe(3)
    expect(good.dueAt).toBe(+new Date(2026, 11, 22, 9, 30))
    expect(rateDeckCard({ ...good, easeFactor: 1.3 }, 0, good.dueAt).easeFactor).toBe(1.3)
  })
})
