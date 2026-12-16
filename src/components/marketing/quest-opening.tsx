'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, RotateCcw, SkipForward, Sparkles } from 'lucide-react'
import { usePrefs } from '@/components/theme-provider'

const KEY = 'lernio-cinematic-intro-v4'
export function QuestOpening() {
  const { pref } = usePrefs()
  const dialog = useRef<HTMLDialogElement>(null)
  const [playing, setPlaying] = useState(false)
  const [run, setRun] = useState(0)
  const finish = useCallback(() => {
    try { sessionStorage.setItem(KEY, 'complete') } catch {}
    setPlaying(false)
    if (dialog.current?.open) dialog.current.close()
  }, [])
  useEffect(() => {
    try {
      if (sessionStorage.getItem(KEY) === 'complete' || localStorage.getItem(KEY) === 'complete') return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || pref.motion !== 'full' || pref.lowPower) return
      const timer = window.setTimeout(() => { if (!document.hidden) setPlaying(true) }, 50)
      return () => window.clearTimeout(timer)
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    const element = dialog.current
    if (!playing || !element) return
    try { if (!element.open) element.showModal() } catch { finish(); return }
    const timer = window.setTimeout(finish, 2450)
    return () => { window.clearTimeout(timer); if (element.open) element.close() }
  }, [playing, run, finish])
  const replay = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || pref.motion !== 'full' || pref.lowPower) return
    setRun(n => n + 1)
    setPlaying(true)
  }
  return <>
    <button type="button" onClick={replay} className="quest-replay" aria-label="Replay intro"><RotateCcw size={14} aria-hidden="true"/> Replay intro</button>
    <dialog className="quest-opening" ref={dialog} aria-label="Welcome to Lernio" onCancel={e => { e.preventDefault(); finish() }}>
      {playing && <div className="quest-opening__scene" key={run}>
        <div className="quest-opening__sheet quest-opening__sheet--back" aria-hidden="true"/>
        <div className="quest-opening__sheet quest-opening__sheet--front" aria-hidden="true"/>
        <div className="quest-opening__mark" aria-hidden="true"><img src="/brand/lernio-app-icon.svg" alt="" width="100" height="100"/><Sparkles className="quest-opening__spark" size={30}/></div>
        <div className="quest-opening__words"><p className="quest-eyebrow">The learning adventure begins</p><strong><img src="/brand/lernio-wordmark.svg" alt="Lernio" width="222" height="92"/></strong><p>Study differently.</p></div>
        <button autoFocus type="button" onClick={finish} className="quest-opening__skip"><SkipForward size={16}/> Skip intro <ArrowRight size={16}/></button>
      </div>}
    </dialog>
  </>
}
