import { existsSync, readFileSync } from 'node:fs'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_THEME_PREFS } from '@/lib/theme-types'
import { Mascot, MascotWithBubble } from './mascot'
import type { MascotKey, MascotState } from '@/lib/types'

const { usePrefs } = vi.hoisted(() => ({ usePrefs: vi.fn() }))
vi.mock('@/components/theme-provider', () => ({ usePrefs }))

const keys: MascotKey[] = ['leo', 'byte', 'coda', 'pico', 'nova']
const poses: MascotState[] = ['idle', 'greeting', 'thinking', 'explaining', 'hinting', 'correct',
  'try-again', 'achievement', 'warning', 'offline', 'error', 'rest']

describe('Campus crew', () => {
  beforeEach(() => usePrefs.mockReturnValue({ pref: DEFAULT_THEME_PREFS }))

  it('ships one motion asset and one CSS-free still for each visible expression', () => {
    for (const key of keys) for (const pose of poses) {
      const base = `public/mascots/crew-v3/${key}/${pose}`
      expect(existsSync(base + '.svg')).toBe(true)
      const still = readFileSync(base + '-still.svg', 'utf8')
      expect(still).toContain('<svg')
      expect(still).not.toMatch(/<style|<animate/)
      const rendered = readFileSync(base + '.svg', 'utf8')
      if (pose !== 'offline') {
        expect(rendered).toContain('@media(prefers-reduced-motion:reduce)')
        expect(rendered).not.toContain('infinite')
        for (const [, animation] of rendered.matchAll(/animation:([a-z]+) /g)) {
          expect(rendered).toContain('@keyframes ' + animation + '{')
        }
      }
    }
  })

  it('updates the pose on an actual state change and labels the image', () => {
    const { rerender } = render(<Mascot mascot="leo" state="thinking" />)
    expect(screen.getByRole('img', { name: 'LEO mascot' })).toHaveAttribute('src', '/mascots/crew-v3/leo/thinking.svg')
    rerender(<Mascot mascot="leo" state="explaining" />)
    expect(screen.getByRole('img', { name: 'LEO mascot' })).toHaveAttribute('src', '/mascots/crew-v3/leo/explaining.svg')
  })

  it.each([{ reducedMotion: true }, { lowPower: true }])('honors motion preference %o', (preference) => {
    usePrefs.mockReturnValue({ pref: { ...DEFAULT_THEME_PREFS, ...preference } })
    render(<Mascot mascot="coda" state="greeting" size={40} compact />)
    expect(screen.getByRole('img')).toHaveAttribute('src', '/mascots/crew-v3/coda/greeting-still.svg')
    expect(screen.getByRole('img')).toHaveAttribute('width', '28')
  })

  it('supports truly still decorative avatars and quiet offline poses', () => {
    const { rerender } = render(<Mascot mascot="nova" animated={false} decorative />)
    expect(screen.getByAltText('')).toHaveAttribute('src', '/mascots/crew-v3/nova/idle-still.svg')
    rerender(<Mascot mascot="nova" state="offline" />)
    expect(screen.getByRole('img')).toHaveAttribute('src', '/mascots/crew-v3/nova/offline-still.svg')
  })

  it('keeps the placeholder with mascots disabled and displays nothing in exam-hidden mode', () => {
    usePrefs.mockReturnValue({ pref: { ...DEFAULT_THEME_PREFS, mascotsEnabled: false } })
    const { rerender } = render(<Mascot mascot="byte" fallback={<span>Fallback</span>} />)
    expect(screen.getByText('Fallback')).toBeInTheDocument()
    rerender(<Mascot mascot="byte" state="exam-hidden" fallback={<span>Fallback</span>} />)
    expect(screen.queryByText('Fallback')).not.toBeInTheDocument()
    rerender(<MascotWithBubble mascot="pico" message="Hint" />)
    expect(screen.queryByText('Hint')).not.toBeInTheDocument()
  })
})
