'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useMotionPolicy } from '@/components/motion/motion-provider'

// Start at navigation intent. Waiting for the pathname change misses the network delay.
export function RouteLoadingBar() {
  const path = usePathname()
  const bar = useRef<HTMLDivElement>(null)
  const { decorativeEnabled } = useMotionPolicy()

  useEffect(() => {
    const indicator = bar.current
    if (!indicator) return
    let timer = 0
    let timeout = 0
    function stop() {
      clearTimeout(timer)
      clearTimeout(timeout)
      if (indicator) indicator.hidden = true
    }
    function begin(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!(link instanceof HTMLAnchorElement) || link.download || link.hasAttribute('download') ||
          (link.target && link.target !== '_self') || link.origin !== location.origin ||
          link.pathname === location.pathname || link.pathname.startsWith('/api/')) return
      stop()
      timer = window.setTimeout(() => { if (indicator) indicator.hidden = false }, 180)
      timeout = window.setTimeout(stop, 12000)
    }
    document.addEventListener('click', begin, true)
    window.addEventListener('pageshow', stop)
    return () => {
      stop()
      document.removeEventListener('click', begin, true)
      window.removeEventListener('pageshow', stop)
    }
  }, [path])

  useEffect(() => {
    if (!decorativeEnabled || !('IntersectionObserver' in window)) return
    const animations = new Set<Animation>()
    const observer = new IntersectionObserver(entries => {
      let delay = 0
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        if (entry.target.matches(':focus-within') || entry.boundingClientRect.top < 0) continue
        const motion = entry.target.animate(
          [{ opacity: .28, translate: '0 22px' }, { opacity: 1, translate: '0 0' }],
          { duration: 510, delay, fill: 'backwards', easing: 'cubic-bezier(.16,.85,.24,1)' },
        )
        delay = Math.min(delay + 65, 195)
        animations.add(motion)
        motion.onfinish = () => animations.delete(motion)
      }
    }, { rootMargin: '0px 0px -4% 0px' })
    const selector = '.workbench>div,.workbench>.circuit,.mini-lesson>div,.leo-study>div,.campus-index>*,.marketing-section .marketing-container,main [data-slot="card"],main .catalog-term,.desk-tools>*,main article>section'
    for (const item of document.querySelectorAll(selector)) {
      if (item.getBoundingClientRect().top >= window.innerHeight && !item.parentElement?.closest(selector)) {
        observer.observe(item)
      }
    }
    return () => {
      observer.disconnect()
      animations.forEach(animation => animation.cancel())
    }
  }, [path, decorativeEnabled])

  return (
    <div ref={bar} hidden className="fixed top-0 left-0 right-0 z-[60] h-1 pointer-events-none overflow-hidden"
      role="progressbar" aria-label="Loading">
      <div className="route-progress h-full w-1/3 bg-primary" />
    </div>
  )
}
