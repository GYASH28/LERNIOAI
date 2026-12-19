'use client'

import { useEffect, useRef, useState } from 'react'
import { ObservatoryFilm } from './observatory-film'
import { Moon, RotateCcw, Sun } from 'lucide-react'
import { useMotionPolicy } from '@/components/motion/motion-provider'
import { LANDING_INTRO_STORAGE_KEY, introDurationMs, resolveLandingIntroMode } from '@/lib/motion/landing-intro'

export function CinematicIntro() {
  const sky = useRef<HTMLDivElement>(null)
  const replayed = useRef(0)
  const [film, setFilm] = useState<'full' | 'compact' | null>(null)
  const [day, setDay] = useState(false)
  const [replay, setReplay] = useState(0)
  const { level, lowPower, decorativeEnabled } = useMotionPolicy()

  useEffect(() => {
    const scene = sky.current
    if (!scene || !decorativeEnabled) return
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } }
    let seen = false
    try { seen = sessionStorage.getItem(LANDING_INTRO_STORAGE_KEY) === 'complete' } catch { /* Private browsing */ }
    const mode = resolveLandingIntroMode({
      hasSeenIntro: seen && replayed.current === replay,
      motionPreference: level,
      prefersReducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      lowPower,
      saveData: !!device.connection?.saveData,
      effectiveType: device.connection?.effectiveType,
      deviceMemory: device.deviceMemory,
    })
    if (mode === 'skip' || mode === 'reduced') return
    replayed.current = replay
    try { sessionStorage.setItem(LANDING_INTRO_STORAGE_KEY,'complete') } catch { /* Session storage unavailable */ }
    if (replay || (!window.location.hash && !window.scrollY && document.activeElement === document.body)) {
      setFilm(mode)
    }
  }, [decorativeEnabled, level, lowPower, replay])

  useEffect(() => {
    const scene = sky.current
    if (film || !scene || !decorativeEnabled || level !== 'full') return
    const mode = lowPower ? 'compact' : 'full'
    const duration = introDurationMs(mode, innerWidth)
    const animations: Animation[] = []
    const fly = (selector: string, frames: Keyframe[], delay: number, fraction: number) => {
      const element = scene.querySelector(selector)
      if (element) animations.push(element.animate(frames, {
        duration: duration * fraction, delay: duration * delay, fill: 'backwards', easing: 'cubic-bezier(.19,.74,.25,1)',
      }))
    }
    if (mode === 'full') {
      fly('.observatory-art', [{scale:1.09,translate:'-1% 2%'},{scale:1,translate:'0 0'}], 0, .92)
      fly('.flight-trail', [
        {strokeDashoffset:1, opacity:0}, {opacity:1,offset:.15}, {strokeDashoffset:0,opacity:1,offset:.8}, {strokeDashoffset:0,opacity:0},
      ], .05, .89)
      fly('.flight-plane', [
        {offsetDistance:'0%',opacity:0}, {opacity:1,offset:.12}, {offsetDistance:'100%',opacity:1,offset:.8}, {offsetDistance:'100%',opacity:0},
      ], .05, .89)
      fly('.shooting-star', [
        {translate:'18vw -6vw',opacity:0}, {opacity:1,offset:.2}, {translate:'-8vw 3vw',opacity:0},
      ], .07, .56)
    }
    for (let i=1;i<=5;i++) {
      fly('.signal-'+i, [{scale:0,opacity:0},{scale:1.6,opacity:1,offset:.32},{scale:1,opacity:.75}], .15+i*.09,.32)
    }
    return () => animations.forEach(animation => animation.cancel())
  }, [decorativeEnabled, level, lowPower, film])

  return (
    <>
      {film && decorativeEnabled && <ObservatoryFilm compact={film === 'compact'} onFinish={() => setFilm(null)} />}
      <div ref={sky} className="observatory-scene" aria-hidden="true">
        <div className="observatory-art"/>
        {day && <div className="day-art" />}
        <div className="shooting-star"/>
        <svg aria-hidden="true" className="flight" viewBox="0 0 600 240">
          <path className="flight-trail" pathLength="1" d="M12 194C146 80 223 242 301 145S159 39 253 148S447 169 568 44"
            fill="none" stroke="#ffda86" strokeWidth="2" strokeDasharray="1" />
          <g className="flight-plane">
            <path d="M-20 -16 24 0-20 15-9 0Z" fill="#ff9a53" stroke="#ffecbd" strokeWidth="2"/>
            <path d="M-20 -16 24 0-9 0Z" fill="#fff1c3" />
          </g>
        </svg>
        {[1,2,3,4,5].map(i => <i key={i} className={'signal signal-'+i} />)}
      </div>
      <div className="scene-controls">
        <button type="button" onClick={() => setDay(value => !value)} aria-label={day ? 'Show night campus' : 'Show day campus'}>
          {day ? <Moon size={17}/> : <Sun size={17}/>} {day ? 'Night' : 'Day'} view
        </button>
        <button type="button" title="Replay intro" aria-label="Replay intro" disabled={!decorativeEnabled}
          onClick={() => { setDay(false); setReplay(value => value+1) }}><RotateCcw size={17}/></button>
      </div>
    </>
  )
}
