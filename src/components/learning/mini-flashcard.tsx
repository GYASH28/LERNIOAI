'use client'

import { useState } from 'react'
import { RotateCcw, Lightbulb } from 'lucide-react'
import type { Flashcard } from '@/lib/curriculum/lesson-notes-loader'

export function MiniFlashcard({ card }: { card: Flashcard }) {
  const [flipped, setFlipped] = useState(false)
  const [showHint, setShowHint] = useState(false)

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div
        className="mini-flashcard"
        data-flipped={flipped}
        onClick={() => setFlipped((v) => !v)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setFlipped((v) => !v)
          }
        }}
        aria-pressed={flipped}
        aria-label={flipped ? 'Answer: ' + card.back + '. Show question' : 'Question: ' + card.front + '. Show answer'}
      >
        <div className="mini-flashcard__inner">
          <div aria-hidden={flipped} className="mini-flashcard__face mini-flashcard__face--front">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Q</p>
              <p>{card.front}</p>
            </div>
          </div>
          <div aria-hidden={!flipped} className="mini-flashcard__face mini-flashcard__face--back">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-primary mb-1">A</p>
              <p>{card.back}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
        <button
          onClick={(e) => {
            e.stopPropagation()
            setFlipped((v) => !v)
          }}
          className="flex min-h-10 items-center gap-1 px-2 text-xs hover:text-foreground"
          type="button"
        >
          <RotateCcw className="h-3 w-3" /> Flip
        </button>
        {card.hint && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              setShowHint((v) => !v)
            }}
            className="flex min-h-10 items-center gap-1 px-2 text-xs hover:text-foreground"
            type="button"
          >
            <Lightbulb className="h-3 w-3" /> {showHint ? 'Hide hint' : 'Hint'}
          </button>
        )}
      </div>
      {showHint && card.hint && (
        <p className="text-xs text-amber-600 dark:text-amber-400 italic px-1">{card.hint}</p>
      )}
    </div>
  )
}

export function MiniFlashcardGrid({ cards }: { cards: Flashcard[] }) {
  return (
    <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))]">
      {cards.map((c, i) => (
        <MiniFlashcard key={i} card={c} />
      ))}
    </div>
  )
}
