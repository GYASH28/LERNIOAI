'use client'

import Image from 'next/image'
import type { ReactNode } from 'react'
import { usePrefs } from '@/components/theme-provider'
import { cn } from '@/lib/utils'
import type { MascotKey, MascotState } from '@/lib/types'

interface MascotProps {
  mascot: MascotKey
  state?: MascotState
  size?: number
  className?: string
  animated?: boolean
  /** When true (or when pref.compactMascot is on), the mascot renders at ~70% size. */
  compact?: boolean
  decorative?: boolean
  /** A non-mascot icon to use when mascots are switched off. */
  fallback?: ReactNode
}

const CREW_NAMES: Record<MascotKey, string> = {
  leo: 'LEO', byte: 'Byte', coda: 'Coda', pico: 'Pico', nova: 'Nova',
}

export function Mascot({ mascot, state = 'idle', size = 80, className, animated = true, compact, decorative = false, fallback = null }: MascotProps) {
  const { pref } = usePrefs()
  if (state === 'exam-hidden') return null
  if (!pref.mascotsEnabled) return fallback
  const effectiveSize = compact || pref.compactMascot ? Math.round(size * .7) : size
  const still = !animated || pref.reducedMotion || pref.lowPower || state === 'offline'
  const src = `/mascots/crew-v3/${mascot}/${state}${still ? '-still' : ''}.svg`
  return (
    <span data-mascot={mascot} data-mascot-state={state} className={cn('inline-flex shrink-0 items-center justify-center', className)}>
      <Image src={src} width={effectiveSize} height={effectiveSize} unoptimized
        alt={decorative ? '' : `${CREW_NAMES[mascot]} mascot`} draggable={false} />
    </span>
  )
}

// Mascot with speech bubble
export function MascotWithBubble({
  mascot,
  state = 'explaining',
  message,
  size = 72,
  className,
  onDismiss,
}: {
  mascot: MascotKey
  state?: MascotState
  message: string
  size?: number
  className?: string
  onDismiss?: () => void
}) {
  const { pref } = usePrefs()
  if (!pref.mascotsEnabled || state === 'exam-hidden') return null
  return (
    <div className={cn('flex items-start gap-3', className)}>
      <Mascot mascot={mascot} state={state} size={size} />
      <div className="relative flex-1 rounded-2xl rounded-tl-none bg-card border border-border p-3 shadow-sm max-w-sm">
        <p className="text-sm leading-relaxed">{message}</p>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="absolute -top-2 -right-2 rounded-full bg-muted hover:bg-muted-foreground/20 w-5 h-5 flex items-center justify-center text-xs"
            aria-label="Dismiss"
          >
            ×
          </button>
        )}
      </div>
    </div>
  )
}
