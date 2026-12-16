'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, BookOpen, PenTool, Bot, RotateCw, Library, CalendarCheck, FlaskConical, Code2, FileText, BarChart3, Users, Trophy, Award, Bell, ClipboardList, User, Settings, HelpCircle, MessageSquare, Grid2X2, X, Search } from 'lucide-react'

const apps = [
  { href: '/dashboard', name: 'Dashboard', icon: LayoutDashboard, tone: 'butter' },
  { href: '/learn', name: 'Subjects', icon: BookOpen, tone: 'mint' },
  { href: '/practice', name: 'Practice', icon: PenTool, tone: 'peach' },
  { href: '/tutor', name: 'AI Tutor (LEO)', icon: Bot, tone: 'lilac' },
  { href: '/revision', name: 'Revision', icon: RotateCw, tone: 'rose' },
  { href: '/materials', name: 'Resources', icon: Library, tone: 'blue' },
  { href: '/planner', name: 'Planner', icon: CalendarCheck, tone: 'butter' },
  { href: '/labs', name: 'Labs', icon: FlaskConical, tone: 'mint' },
  { href: '/coding', name: 'Coding lab', icon: Code2, tone: 'blue' },
  { href: '/exams', name: 'Exams', icon: FileText, tone: 'peach' },
  { href: '/analytics', name: 'Progress', icon: BarChart3, tone: 'lilac' },
  { href: '/community', name: 'Community', icon: Users, tone: 'mint' },
  { href: '/leaderboard', name: 'Leaderboard', icon: Trophy, tone: 'butter' },
  { href: '/achievements', name: 'Achievements', icon: Award, tone: 'rose' },
  { href: '/class', name: 'My class', icon: Users, tone: 'blue' },
  { href: '/attendance', name: 'Attendance', icon: ClipboardList, tone: 'mint' },
  { href: '/notifications', name: 'Notifications', icon: Bell, tone: 'peach' },
  { href: '/profile', name: 'Profile', icon: User, tone: 'lilac' },
  { href: '/settings', name: 'Settings', icon: Settings, tone: 'blue' },
  { href: '/help', name: 'Help', icon: HelpCircle, tone: 'butter' },
  { href: '/feedback', name: 'Feedback', icon: MessageSquare, tone: 'rose' },
]
export function QuestDock() {
  const pathname = usePathname() || '/'
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const active = (href: string) => pathname === href || pathname.startsWith(href + '/')
  useEffect(() => {
    const el = dialog.current
    if (!el) return
    try { if (open && !el.open) el.showModal() } catch { setOpen(false) }
    if (!open && el.open) el.close()
  }, [open])
  useEffect(() => { setOpen(false); setQuery('') }, [pathname])
  return (
    <>
      <nav className="quest-dock" aria-label="Learning workspace"><div className="editorial-nav-caption">YOUR STUDY DESK</div>
        {[...apps.slice(0,7),apps[7],apps[9],apps[10],apps[18]].map((app, i) => (
          <Link className="quest-dock__item" data-secondary={i >= 5 ? 'true' : undefined} data-extra={i>=7?"true":undefined} href={app.href} key={app.href} aria-current={active(app.href) ? 'page' : undefined}>
            <span className="quest-dock__tile" data-tone={app.tone}><app.icon aria-hidden="true" size={23}/></span>
            <span className="quest-dock__label">{app.name}</span>
          </Link>
        ))}
        <span className="quest-dock__separator" aria-hidden="true"/>
        <button ref={trigger} type="button" className="quest-dock__item" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
          <span className="quest-dock__tile" data-tone="ink"><Grid2X2 size={23} aria-hidden="true"/></span>
          <span className="quest-dock__label">All apps</span>
        </button>
      <div className="editorial-nav-foot" aria-hidden="true"><span>✳</span><strong>Little steps.<br/>Big things.</strong><small>YOU’VE GOT THIS.</small><img src="/brand/study-companion.svg" alt="" width="620" height="410" loading="lazy"/></div></nav>
      <dialog ref={dialog} className="quest-launchpad" aria-labelledby="quest-launchpad-title" onClose={() => { setOpen(false); trigger.current?.focus() }} onClick={event => { if (event.target === event.currentTarget) setOpen(false) }}>
        <div className="quest-launchpad__body">
          <div className="quest-launchpad__head">
            <div><span className="quest-eyebrow">LERNIO / LAUNCHPAD</span><h2 id="quest-launchpad-title">Your study universe.</h2></div>
            <button type="button" className="quest-launchpad__close" aria-label="Close all apps" onClick={() => setOpen(false)}><X size={20}/></button>
          </div>
          <label className="studio-launch-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a tool…" aria-label="Find an app"/></label><div className="quest-launchpad__grid">
            {apps.filter(app=>app.name.toLowerCase().includes(query.trim().toLowerCase())).map(app => <Link href={app.href} key={app.href} onClick={() => setOpen(false)} aria-current={active(app.href) ? 'page' : undefined} className="quest-launchpad__app"><span className="quest-dock__tile" data-tone={app.tone}><app.icon size={26} aria-hidden="true"/></span><span>{app.name}</span></Link>)}
          </div>{query.trim() && !apps.some(app=>app.name.toLowerCase().includes(query.trim().toLowerCase())) && <p className="py-5 text-sm text-muted-foreground" role="status">No tools match your search.</p>}
        </div>
      </dialog>
    </>
  )
}
