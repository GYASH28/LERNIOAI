'use client'

import { useCallback, useMemo, useSyncExternalStore } from 'react'

const empty = '[]'
const keyFor = (student: string) => JSON.stringify(['lernio.lesson-completion.v1', student])
const lessonKey = (subject: string, lesson: string) => subject.toUpperCase() + ':' + lesson
const notify = 'lernio-lesson-completion'
const serverSnapshot = () => empty
function subscribe(listener: () => void) {
  window.addEventListener('storage', listener)
  window.addEventListener(notify, listener)
  return () => {
    window.removeEventListener('storage', listener)
    window.removeEventListener(notify, listener)
  }
}

export function decodeCompletion(raw: string): Set<string> {
  try {
    const parsed: unknown = JSON.parse(raw)
    return new Set(Array.isArray(parsed) ? parsed.filter((v): v is string =>
      typeof v === 'string' && /^[A-Z0-9-]+:[a-z0-9-]+$/.test(v),
    ) : [])
  } catch { return new Set() }
}
export function useLessonCompletion(student?: string) {
  const key = student ? keyFor(student) : null
  const read = useCallback(() => {
    try { return key ? localStorage.getItem(key) ?? empty : empty } catch { return empty }
  }, [key])
  const raw = useSyncExternalStore(subscribe, read, serverSnapshot)
  const seen = useMemo(() => decodeCompletion(raw), [raw])
  return {
    count: seen.size,
    isComplete: (subject: string, slug: string) => seen.has(lessonKey(subject, slug)),
    toggle(subject: string, slug: string) {
      if (!key) return false
      try {
        const next = decodeCompletion(read())
        const id = lessonKey(subject, slug)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        localStorage.setItem(key, JSON.stringify([...next]))
        window.dispatchEvent(new Event(notify))
        return true
      } catch { return false }
    },
  }
}
