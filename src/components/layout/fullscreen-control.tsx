'use client'

import { useState, useEffect } from 'react'
import { Maximize, Minimize } from 'lucide-react'

export function FullscreenControl() {
  const [active, setActive] = useState(false)
  const [supported, setSupported] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    function sync() {
      setSupported(Boolean(document.fullscreenEnabled))
      setActive(document.fullscreenElement === document.documentElement)
    }
    sync()
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  if (!supported) return null
  const label = active ? 'Exit full screen' : 'Enter full screen'
  const Icon = active ? Minimize : Maximize
  return (
    <>
      <button type="button" aria-label={label} title={label}
        className="full-view grid size-10 place-items-center rounded-lg hover:bg-muted"
        onClick={async () => {
          setError(false)
          try {
            if (active) await document.exitFullscreen()
            else await document.documentElement.requestFullscreen()
          } catch {
            setError(true)
          }
        }}>
        <Icon size={17} />
      </button>
      {error && <button type="button" onClick={() => setError(false)}
        className="absolute right-2 top-full rounded-lg border bg-card p-3 text-sm">
        Full screen unavailable. Dismiss
      </button>}
    </>
  )
}
