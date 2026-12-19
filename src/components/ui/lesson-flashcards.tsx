'use client'

import Link from 'next/link'
import { useAppStore } from '@/store/app-store'
import { useSearchParams } from 'next/navigation'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { RecallQuality } from '@/lib/revision/flashcard-schedule'
import {
  CARD_BACK_LIMIT, CARD_FRONT_LIMIT, deckStorageKey, emptyDeck, rateDeckCard, readDeck,
  type DeckSelection, type PersonalCard, type StoredDeck,
} from '@/lib/revision/lesson-deck-storage'
import { lessonDeckHref, type DeckSubject } from '@/lib/revision/lesson-deck-types'

const field = 'min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm'
const ratings = [['Again', 1], ['Hard', 3], ['Good', 4], ['Easy', 5]] as const

export function LessonFlashcards({ studentId }: { studentId: string }) {
  const [subjects, setSubjects] = useState<DeckSubject[] | null>(null)
  const [failure, setFailure] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/revision/deck', { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('Lesson deck unavailable')
        const { data } = await response.json()
        if (data?.studentId !== studentId || !Array.isArray(data?.subjects)) throw new Error('Student session changed')
        return data.subjects as DeckSubject[]
      })
      .then(data => { if (!controller.signal.aborted) setSubjects(data) })
      .catch(() => { if (!controller.signal.aborted) setFailure(true) })
    return () => controller.abort()
  }, [studentId, retry])

  if (failure) return (
    <div className="space-y-3" role="alert">
      <p>Could not load lesson flashcards. Check your connection and sign-in session.</p>
      <Button onClick={() => { setFailure(false); setRetry(count => count + 1) }}>Try again</Button>
    </div>
  )
  if (!subjects) return <p role="status">Loading lesson flashcards…</p>
  return <Deck key={studentId} studentId={studentId} subjects={subjects} />
}

function Deck({ studentId, subjects }: { studentId: string; subjects: DeckSubject[] }) {
  const key = deckStorageKey(studentId)
  const accountSemester = useAppStore(state => state.user?.semesterNumber)
  const answerId = useId()
  const params = useSearchParams()
  const [{ deck, storageFailed }, setSaved] = useState(() => {
    let deck = emptyDeck()
    let storageFailed = false
    try { deck = readDeck(window.localStorage, key) } catch { storageFailed = true }
    if (accountSemester && deck.accountSemester !== accountSemester) {
      deck.selection = { ...emptyDeck().selection, semester: String(accountSemester) }
    }
    const source = subjects.find(item => item.code === params.get('subject'))
    const slug = params.get('lesson')
    const unit = source?.units.find(item => item.lessons.some(lesson => lesson.slug === slug))
    if (source && !slug) {
      deck.selection = { ...emptyDeck().selection, semester: String(source.semester), subject: source.code }
    } else if (source && slug && unit) {
      deck.selection = { ...emptyDeck().selection, semester: String(source.semester), subject: source.code, unit: String(unit.number), lesson: slug }
    }
    return { deck, storageFailed }
  })
  const [now, setNow] = useState(() => Date.now())
  const [editor, setEditor] = useState<PersonalCard | 'new' | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const revealButton = useRef<HTMLButtonElement>(null)
  const firstRating = useRef<HTMLButtonElement>(null)
  const createButton = useRef<HTMLButtonElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const focusAfterRender = useRef<'reveal' | 'rating' | 'create' | 'edit' | null>(null)

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== key && event.key !== null) return
      try { setSaved({ deck: readDeck(window.localStorage, key), storageFailed: false }) }
      catch { setSaved(previous => ({ ...previous, storageFailed: true })) }
    }
    const updateTime = () => setNow(Date.now())
    const timer = setInterval(updateTime, 60_000)
    window.addEventListener('storage', sync)
    window.addEventListener('focus', updateTime)
    return () => {
      clearInterval(timer)
      window.removeEventListener('storage', sync)
      window.removeEventListener('focus', updateTime)
    }
  }, [key])

  useEffect(() => {
    const targets = { reveal: revealButton, rating: firstRating, create: createButton, edit: editButton }
    if (focusAfterRender.current) (targets[focusAfterRender.current].current ?? createButton.current)?.focus()
    focusAfterRender.current = null
  })

  function commit(update: (latest: StoredDeck) => StoredDeck) {
    if (params.has('lesson') || params.has('subject')) {
      const url = new URL(window.location.href)
      url.searchParams.delete('lesson')
      url.searchParams.delete('subject')
      window.history.replaceState(null, '', url)
    }
    let next = update(deck)
    try {
      const storage = window.localStorage
      if (!storageFailed) next = update(readDeck(storage, key))
      next.accountSemester = accountSemester ?? undefined
      storage.setItem(key, JSON.stringify(next))
      setSaved({ deck: next, storageFailed: false })
    } catch { setSaved({ deck: next, storageFailed: true }) }
  }

  const { selection } = deck
  const semesters = [...new Set(subjects.map(item => item.semester))].sort((a, b) => a - b)
  const semesterSubjects = subjects.filter(item => !selection.semester || String(item.semester) === selection.semester)
  const subject = semesterSubjects.find(item => item.code === selection.subject)
  const available = (subject ? [subject] : semesterSubjects).flatMap(item => item.units
    .filter(unit => !subject || !selection.unit || String(unit.number) === selection.unit)
    .flatMap(unit => unit.lessons.map(lesson => ({ ...lesson, subject: item, unit }))))
  const lessons = subject && selection.lesson ? available.filter(item => item.slug === selection.lesson) : available
  const cards = lessons.flatMap(lesson => [
    ...lesson.cards.map(card => ({ ...card, lesson, personal: null })),
    ...deck.cards.filter(card => card.subjectCode === lesson.subject.code && card.lessonSlug === lesson.slug)
      .map(card => ({ ...card, lesson, personal: card })),
  ])
  const due = cards.filter(card => (deck.reviews[card.id]?.dueAt ?? Infinity) <= now)
    .sort((a, b) => deck.reviews[a.id].dueAt - deck.reviews[b.id].dueAt)
  const visible = selection.mode === 'due' ? due : selection.mode === 'personal' ? cards.filter(card => card.personal) : cards
  const index = Math.max(0, visible.findIndex(card => card.id === selection.cardId))
  const card = visible[index]
  const revealed = Boolean(card && selection.cardId === card.id && selection.revealed)
  const review = card ? deck.reviews[card.id] : undefined

  function select(changes: Partial<DeckSelection>) {
    setEditor(null)
    setAnnouncement('')
    commit(latest => ({ ...latest, selection: { ...selection, cardId: '', revealed: false, ...changes } }))
  }

  function removePersonal(target: PersonalCard) {
    if (!window.confirm('Delete this personal card and its review history?')) return
    focusAfterRender.current = 'create'
    commit(latest => {
      const reviews = { ...latest.reviews }
      delete reviews[target.id]
      return { ...latest, cards: latest.cards.filter(item => item.id !== target.id), reviews,
        selection: { ...selection, cardId: '', revealed: false } }
    })
    setAnnouncement('Personal card deleted.')
  }

  function navigate(offset: number) {
    const next = visible[index + offset]
    if (!next) return
    focusAfterRender.current = 'reveal'
    select({ cardId: next.id })
  }

  function rate(quality: RecallQuality) {
    if (!card || !revealed) return
    const ratedAt = Date.now()
    const next = visible[index + 1] ?? (selection.mode === 'due' ? visible.find(item => item.id !== card.id) : card)
    focusAfterRender.current = 'reveal'
    commit(latest => ({
      ...latest,
      selection: { ...selection, cardId: next?.id ?? '', revealed: false },
      reviews: { ...latest.reviews, [card.id]: rateDeckCard(latest.reviews[card.id], quality, ratedAt) },
    }))
    setNow(ratedAt)
    setAnnouncement('Recall rating recorded.')
  }

  function savePersonal(card: PersonalCard) {
    focusAfterRender.current = 'reveal'
    commit(latest => ({
      ...latest,
      cards: latest.cards.some(item => item.id === card.id)
        ? latest.cards.map(item => item.id === card.id ? card : item)
        : [...latest.cards, card],
      selection: { ...selection, mode: 'personal', cardId: card.id, revealed: false },
    }))
    setEditor(null)
    setAnnouncement('Personal card recorded.')
  }

  return (
    <section aria-label="Lesson flashcards" className="lesson-deck">
      <div className="deck-controls">
      <div className="grid min-w-0 gap-3">
        <label className="min-w-0 space-y-1 text-sm font-medium">Semester
          <select className={field} value={selection.semester} onChange={event => select({ semester: event.target.value, subject: '', unit: '', lesson: '' })}>
            <option value="">All semesters</option>
            {semesters.map(number => <option key={number} value={number}>Semester {number}</option>)}
          </select>
        </label>
        <label className="min-w-0 space-y-1 text-sm font-medium">Subject
          <select className={field} value={subject?.code ?? ''} onChange={event => select({ subject: event.target.value, unit: '', lesson: '' })}>
            <option value="">All subjects</option>
            {semesterSubjects.map(item => <option key={item.code} value={item.code}>{item.name} ({item.code})</option>)}
          </select>
        </label>
        <label className="min-w-0 space-y-1 text-sm font-medium">Unit
          <select className={field} value={selection.unit} disabled={!subject?.units.length} onChange={event => select({ unit: event.target.value, lesson: '' })}>
            <option value="">All units</option>
            {subject?.units.map(unit => <option key={unit.number} value={unit.number}>{unit.number}. {unit.title}</option>)}
          </select>
        </label>
        <label className="min-w-0 space-y-1 text-sm font-medium">Lesson
          <select className={field} disabled={!subject || !available.length} value={selection.lesson ?? ''} onChange={event => select({ lesson: event.target.value })}>
            <option value="">All lessons</option>
            {subject && available.map(item => <option key={item.slug} value={item.slug}>{item.title}</option>)}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {([['browse', 'All cards'], ['due', `Due cards (${due.length})`], ['personal', 'My cards']] as const).map(([mode, label]) => (
          <Button key={mode} type="button" variant={selection.mode === mode ? 'secondary' : 'outline'} className="min-h-11"
            aria-pressed={selection.mode === mode} onClick={() => select({ mode })}>{label}</Button>
        ))}
        <Button ref={createButton} type="button" className="min-h-11" disabled={!lessons.length || Boolean(editor)}
          onClick={() => { setAnnouncement(''); setEditor('new') }}>Create card</Button>
      </div>
      <p className="text-sm text-muted-foreground">Personal cards and lesson review progress stay in this browser under your account.</p>
      {storageFailed && <p role="alert">Browser storage is unavailable. Your changes may be lost on reload.</p>}
      <p role="status" className="sr-only">{announcement}</p>
      </div>
      <Card className="min-w-0">
        <CardContent className="space-y-4 p-4 sm:p-6">
          {editor ? <PersonalCardEditor current={editor === 'new' ? null : editor} lessons={lessons} initialLesson={card?.lesson}
            onSave={savePersonal} onCancel={() => {
              focusAfterRender.current = editor === 'new' ? 'create' : 'edit'
              setEditor(null)
            }}
          /> : card ? (
            <>
              <section aria-label="Study card" key={card.id} className="space-y-4" onKeyDown={event => {
                if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                event.preventDefault()
                navigate(event.key === 'ArrowLeft' ? -1 : 1)
              }}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                  <span>{card.lesson.subject.name} · Unit {card.lesson.unit.number}</span>
                  <span aria-live="polite">Card {index + 1} of {visible.length}</span>
                </div>
                <progress className="w-full accent-primary" aria-label="Card position" value={index + 1} max={visible.length} />
                <h3 className="whitespace-pre-wrap break-words text-xl font-semibold">{card.front}</h3>
                {revealed ? (
                  <div className="space-y-4">
                    <div id={answerId} className="whitespace-pre-wrap break-words border-l-2 border-primary pl-3">{card.back}</div>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Rate your recall">
                      {ratings.map(([label, quality], i) => (
                        <Button ref={i === 0 ? firstRating : undefined} key={quality} type="button" variant="outline"
                          className="min-h-11" aria-describedby={i === 0 ? answerId : undefined} onClick={() => rate(quality)}>{label}</Button>
                      ))}
                    </div>
                  </div>
                ) : <Button ref={revealButton} type="button" className="min-h-11" onClick={() => {
                  focusAfterRender.current = 'rating'
                  commit(latest => ({ ...latest, selection: { ...selection, cardId: card.id, revealed: true } }))
                }}>Reveal answer</Button>}
                {review && <p className="text-sm text-muted-foreground">Next review {new Date(review.dueAt).toLocaleDateString()}</p>}
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" className="min-h-11" disabled={index === 0} onClick={() => navigate(-1)}>Previous card</Button>
                  <Button type="button" variant="outline" className="min-h-11" disabled={index >= visible.length - 1} onClick={() => navigate(1)}>Next card</Button>
                </div>
              </section>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-2">
                <Link className="py-2 text-sm font-medium text-primary underline" href={lessonDeckHref(card.lesson.subject.code, card.lesson.slug)}>
                  Open lesson: {card.lesson.title}
                </Link>
                {card.personal && <Button ref={editButton} type="button" variant="ghost" className="min-h-11"
                  onClick={() => { setAnnouncement(''); setEditor(card.personal) }}>Edit card</Button>}
                {card.personal && <Button type="button" variant="ghost" className="min-h-11 text-destructive"
                  onClick={() => card.personal && removePersonal(card.personal)}>Delete card</Button>}
              </div>
            </>
          ) : <p role="status">
            {!lessons.length ? 'No lessons are available for this selection. Choose another subject or unit.'
              : selection.mode === 'due' ? 'No cards are due in this selection. Review any card in All cards.'
                : selection.mode === 'personal' ? 'No personal cards in this selection. Create a card from a lesson to start.'
                  : 'No lesson cards are available here yet. You can create a personal card from a lesson.'}
          </p>}
        </CardContent>
      </Card>
    </section>
  )
}

type EditorLesson = { slug: string; title: string; subject: DeckSubject }
const lessonKey = (lesson: EditorLesson) => lesson.subject.code + ':' + lesson.slug

function PersonalCardEditor({ current, initialLesson, lessons, onSave, onCancel }: {
  current: PersonalCard | null
  initialLesson?: EditorLesson
  lessons: EditorLesson[]
  onSave: (card: PersonalCard) => void
  onCancel: () => void
}) {
  const [source, setSource] = useState(current ? current.subjectCode + ':' + current.lessonSlug : initialLesson ? lessonKey(initialLesson) : '')
  const [front, setFront] = useState(current?.front ?? '')
  const [back, setBack] = useState(current?.back ?? '')
  const prompt = useRef<HTMLTextAreaElement>(null)

  useEffect(() => { prompt.current?.focus() }, [])

  function submit(event: FormEvent) {
    event.preventDefault()
    const lesson = lessons.find(item => lessonKey(item) === source)
    if (!lesson || !front.trim() || !back.trim()) return
    onSave({
      id: current?.id ?? 'personal:' + crypto.randomUUID(),
      subjectCode: lesson.subject.code,
      lessonSlug: lesson.slug,
      front: front.trim(),
      back: back.trim(),
    })
  }

  return (
    <form className="space-y-4" onSubmit={submit} onKeyDown={event => {
      if (event.key === 'Escape') { event.stopPropagation(); onCancel() }
    }}>
      <h3 className="font-semibold">{current ? 'Edit personal card' : 'Create a personal card'}</h3>
      <label className="block space-y-1 text-sm font-medium">Lesson
        <select className={field} required value={source} onChange={event => setSource(event.target.value)}>
          <option value="">Choose a lesson</option>
          {lessons.map(lesson => <option key={lessonKey(lesson)} value={lessonKey(lesson)}>{lesson.subject.code} · {lesson.title}</option>)}
        </select>
      </label>
      <label className="block space-y-1 text-sm font-medium">Prompt
        <textarea className={field + ' min-h-24 py-2'} ref={prompt} required maxLength={CARD_FRONT_LIMIT} value={front} onChange={event => setFront(event.target.value)} />
      </label>
      <label className="block space-y-1 text-sm font-medium">Answer
        <textarea className={field + ' min-h-24 py-2'} required maxLength={CARD_BACK_LIMIT} value={back} onChange={event => setBack(event.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="min-h-11" disabled={!source || !front.trim() || !back.trim()}>Save card</Button>
        <Button type="button" className="min-h-11" variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  )
}
