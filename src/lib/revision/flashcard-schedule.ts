export type RecallQuality = 0 | 1 | 2 | 3 | 4 | 5

export function nextFlashcardInterval(
  { intervalDays, easeFactor }: { intervalDays: number; easeFactor: number },
  quality: RecallQuality,
) {
  if (quality < 3) {
    return { intervalDays: 1, easeFactor: Math.max(1.3, easeFactor - 0.2) }
  }

  const interval = intervalDays <= 1 ? (quality >= 4 ? 3 : 2) : Math.round(intervalDays * easeFactor)
  const difference = 5 - quality
  const ease = easeFactor + (0.1 - difference * (0.08 + difference * 0.02))
  return { intervalDays: interval, easeFactor: Math.max(1.3, Math.min(2.8, ease)) }
}
