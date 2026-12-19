import { z } from 'zod'
import { nextFlashcardInterval, type RecallQuality } from './flashcard-schedule'

export const CARD_FRONT_LIMIT = 300
export const CARD_BACK_LIMIT = 1600

const personalCardSchema = z.object({
  id: z.string().startsWith('personal:'),
  subjectCode: z.string().min(1),
  lessonSlug: z.string().min(1),
  front: z.string().trim().min(1).max(CARD_FRONT_LIMIT),
  back: z.string().trim().min(1).max(CARD_BACK_LIMIT),
})
const reviewSchema = z.object({
  dueAt: z.number().nonnegative(),
  intervalDays: z.number().int().positive(),
  easeFactor: z.number().min(1.3).max(2.8),
})
const selectionSchema = z.object({
  semester: z.string(),
  subject: z.string(),
  unit: z.string(),
  lesson: z.string().optional(),
  mode: z.enum(['browse', 'due', 'personal']),
  cardId: z.string(),
  revealed: z.boolean(),
})
const deckSchema = z.object({
  accountSemester: z.number().int().optional(),
  cards: z.array(personalCardSchema),
  reviews: z.record(z.string(), reviewSchema),
  selection: selectionSchema,
})

export type PersonalCard = z.infer<typeof personalCardSchema>
export type CardReview = z.infer<typeof reviewSchema>
export type DeckSelection = z.infer<typeof selectionSchema>
export type StoredDeck = z.infer<typeof deckSchema>

export function emptyDeck(): StoredDeck {
  return {
    cards: [],
    reviews: {},
    selection: { semester: '', subject: '', unit: '', mode: 'browse', cardId: '', revealed: false },
  }
}

export function deckStorageKey(studentId: string) {
  return JSON.stringify(['lernio.lesson-deck.v1', studentId])
}

export function readDeck(storage: Pick<Storage, 'getItem'>, key: string): StoredDeck {
  const raw = storage.getItem(key)
  if (!raw) return emptyDeck()
  try {
    const result = deckSchema.safeParse(JSON.parse(raw))
    return result.success ? result.data : emptyDeck()
  } catch {
    return emptyDeck()
  }
}

export function rateDeckCard(previous: CardReview | undefined, quality: RecallQuality, now: number): CardReview {
  const review = nextFlashcardInterval(previous ?? { intervalDays: 1, easeFactor: 2.5 }, quality)
  const due = new Date(now)
  due.setDate(due.getDate() + review.intervalDays)
  return { ...review, dueAt: due.getTime() }
}
