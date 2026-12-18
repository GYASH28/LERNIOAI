'use client'

import { useRef, useState } from 'react'
import type { Flashcard } from '@/lib/curriculum/lesson-notes-loader'
import { MiniFlashcardGrid } from './mini-flashcard'

export function LessonRecall({ cards }: { cards: Flashcard[] }) {
  const [round, setRound] = useState(cards)
  const [index, setIndex] = useState(0)
  const [missed, setMissed] = useState<Flashcard[]>([])
  const [revealed, setRevealed] = useState(false)
  const action = useRef<HTMLButtonElement>(null)
  const card = round[index]

  function reset(next: Flashcard[]) {
    setRound(next)
    setIndex(0)
    setMissed([])
    setRevealed(false)
  }

  function rate(again: boolean) {
    if (again) setMissed([...missed, card])
    setIndex(index + 1)
    setRevealed(false)
    action.current?.focus()
  }

  return (
    <section aria-label="Lesson recall" className="lesson-recall">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3>Flashcards</h3>
        <span className="text-sm">{card ? `Card ${index + 1} of ${round.length}` : 'Round complete'}</span>
      </div>
      <progress aria-label="Cards reviewed" value={index} max={round.length}/>
      <div aria-live="polite" aria-atomic="true">
        {card ? (
          <div key={index}>
            <p className="my-4 text-xl font-bold">{card.front}</p>
            {revealed ? <p className="recall-answer">{card.back}</p> : card.hint && (
              <details><summary className="cursor-pointer py-2">Hint</summary>{card.hint}</details>
            )}
          </div>
        ) : (
          <p className="my-4 text-lg font-semibold">
            You recalled {round.length - missed.length} of {round.length}. {missed.length ? 'Try the missed cards again.' : 'All caught up.'}
          </p>
        )}
      </div>
      <div className="my-4 flex flex-wrap gap-3">
        <button type="button" ref={action} onClick={() => {
          if (!card) reset(missed.length ? missed : cards)
          else if (revealed) rate(false)
          else setRevealed(true)
        }}>{!card ? (missed.length ? 'Retry missed cards' : 'Start over') : revealed ? 'Got it' : 'Reveal answer'}</button>
        {card && revealed && <button type="button" onClick={() => rate(true)}>Review again</button>}
        {!card && !!missed.length && <button type="button" onClick={() => reset(cards)}>Restart all</button>}
      </div>
      <details>
        <summary className="cursor-pointer py-3 text-sm font-semibold">Browse all cards ({cards.length})</summary>
        <MiniFlashcardGrid cards={cards} />
      </details>
    </section>
  )
}
