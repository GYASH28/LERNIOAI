'use client'

import { useCallback, useMemo, useSyncExternalStore } from 'react'

const eventName = 'lernio-practical-change'
const blank = () => '[]'

function subscribe(callback: () => void) {
  window.addEventListener(eventName, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(eventName, callback)
    window.removeEventListener('storage', callback)
  }
}

export function decodePracticalCompletion(raw: string): Set<string> {
  try {
    const value: unknown = JSON.parse(raw)
    return new Set(Array.isArray(value) ? value.filter((id): id is string =>
      typeof id === 'string' && /^[a-z0-9-]{1,80}$/.test(id),
    ) : [])
  } catch { return new Set() }
}

export function usePracticalCompletion(student?: string) {
  const key = student ? JSON.stringify(['lernio.practicals.v1', student]) : null
  const read = useCallback(() => {
    try { return key ? localStorage.getItem(key) ?? blank() : blank() } catch { return blank() }
  }, [key])
  const raw = useSyncExternalStore(subscribe, read, blank)
  const completed = useMemo(() => decodePracticalCompletion(raw), [raw])
  return {
    isComplete: (id: string) => completed.has(id),
    toggle(id: string) {
      if (!key || !/^[a-z0-9-]{1,80}$/.test(id)) return false
      try {
        const next = decodePracticalCompletion(read())
        if (next.has(id)) next.delete(id); else next.add(id)
        localStorage.setItem(key, JSON.stringify([...next]))
        window.dispatchEvent(new Event(eventName))
        return true
      } catch { return false }
    },
  }
}
