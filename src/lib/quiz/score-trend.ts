type Attempt = {
  status?: string | null
  completedAt?: string | Date | null
  score?: number | null
  maxScore?: number | null
}

export function completedScoreTrend(attempts: readonly Attempt[]) {
  return attempts.flatMap(attempt => {
    const { status, completedAt, score, maxScore } = attempt
    if ((status !== 'submitted' && status !== 'locked') ||
        !completedAt || !Number.isFinite(new Date(completedAt).valueOf()) ||
        typeof score !== 'number' || typeof maxScore !== 'number' ||
        !Number.isFinite(score) || !Number.isFinite(maxScore) ||
        score < 0 || maxScore <= 0 || score > maxScore) return []
    return [{ date: new Date(completedAt).valueOf(), score: Math.round(100 * score / maxScore) }]
  }).sort((a, b) => b.date - a.date).slice(0, 10).reverse()
    .map((attempt, i) => ({ name: `Q${i + 1}`, score: attempt.score }))
}
