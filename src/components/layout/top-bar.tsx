'use client'

import { useState, useCallback, useRef, useEffect, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FullscreenControl } from './fullscreen-control'
import { CampusLine } from './campus-line'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { signOut } from 'next-auth/react'
import { useAppStore } from '@/store/app-store'
import { LernioLogoTile } from '@/components/brand/lernio-logo'
import {
  PanelLeftClose,
  PanelsTopLeft,
  LayoutDashboard,
  BookOpen,
  PenTool,
  Bot,
  FlaskConical,
  Code2,
  FileText,
  RotateCw,
  Library,
  CalendarCheck,
  BarChart3,
  User,
  Menu,
  X,
  Flame,
  Zap,
  Settings,
  Search,
  LogOut,
  MessageSquare,
  MessageCircle,
  Sun,
  Moon,
  ChevronDown,
  ChevronUp,
  Trophy,
  HelpCircle,
  Award,
  Bell,
  Users,
  ClipboardList,
} from 'lucide-react'
import type { ViewKey } from '@/lib/types'
import { routeForView } from '@/lib/routes'
import { usePrefs } from '@/components/theme-provider'
import { NotificationBell } from '@/components/navbar/notification-bell'

// NOTE: NAV_ITEMS is defined here AND in sidebar.tsx. The canonical route
// registry is in src/lib/routes.ts (ROUTES array). These local arrays exist
// because they use ViewKey (a union type) which the canonical registry
// cannot enforce at runtime. Future refactoring should unify these.
async function signOutOnCurrentHost() {
  try {
    // NextAuth's default redirect can use a stale Vercel hostname.
    // Revoke this host's cookie first, then navigate locally.
    await signOut({ redirect: false, callbackUrl: '/sign-in' })
    window.location.assign('/sign-in')
  } catch {
    window.alert('We could not sign you out. Check your connection and try again.')
  }
}

const NAV_ITEMS: { key: ViewKey; label: string; icon: typeof BookOpen }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'learn', label: 'Learn', icon: BookOpen },
  { key: 'materials', label: 'Materials', icon: Library },
  { key: 'practice', label: 'Practice', icon: PenTool },
  { key: 'tutor', label: 'AI Tutor', icon: Bot },
  { key: 'labs', label: 'Labs', icon: FlaskConical },
  { key: 'coding', label: 'Coding Lab', icon: Code2 },
  { key: 'exams', label: 'Exams', icon: FileText },
  { key: 'revision', label: 'Revision', icon: RotateCw },
  { key: 'planner', label: 'Planner', icon: CalendarCheck },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
  { key: 'community', label: 'Community', icon: MessageCircle },
  { key: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { key: 'achievements', label: 'Achievements', icon: Award },
  { key: 'class', label: 'My Class', icon: Users },
  { key: 'attendance', label: 'Attendance', icon: ClipboardList },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'profile', label: 'Profile', icon: User },
]

const EXTRA_LINKS: { href: string; label: string; icon: typeof BookOpen }[] = [
  { href: '/practicals', label: 'Practicals', icon: ClipboardList },
  { href: '/feedback', label: 'Feedback', icon: MessageSquare },
  { href: '/help', label: 'Help Center', icon: HelpCircle },
]

function isActivePath(pathname: string, href: string) {
  if (href === '/dashboard' && pathname === '/dashboard') return true
  if (href !== '/dashboard' && pathname.startsWith(href)) return true
  return false
}

const lines = [
  { title: 'Study', stops: NAV_ITEMS.slice(0, 5) },
  { title: 'Workshop', stops: NAV_ITEMS.slice(5, 10) },
  { title: 'Campus', stops: NAV_ITEMS.slice(10) },
]

function navigateStops(event: React.KeyboardEvent<HTMLElement>) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  const stops = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a, button'))
  const index = stops.indexOf(event.target as HTMLElement)
  if (index < 0) return
  event.preventDefault()
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? stops.length - 1
    : (index + (event.key === 'ArrowDown' ? 1 : -1) + stops.length) % stops.length
  stops[next].focus()
}

function subscribeDock(onChange: () => void) {
  window.addEventListener('lernio-dock-change', onChange)
  return () => window.removeEventListener('lernio-dock-change', onChange)
}

function dockIsCompact() {
  return document.documentElement.dataset.dock === 'compact'
}

export function TopBar() {
  const pathname = usePathname() || '/'
  const [hidden, setHidden] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const mobileTrigger = useRef<HTMLButtonElement>(null)
  const directoryTrigger = useRef<HTMLButtonElement>(null)
  const [query, setQuery] = useState('')
  const compact = useSyncExternalStore(subscribeDock, dockIsCompact, () => false)
  const toggleDock = useCallback(() => {
    const root = document.documentElement
    const next = root.dataset.dock !== 'compact'
    root.dataset.dock = next ? 'compact' : 'open'
    window.dispatchEvent(new Event('lernio-dock-change'))
    try { localStorage.setItem('lernio-dock', root.dataset.dock) } catch { /* Session only */ }
  }, [])

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.altKey || event.shiftKey ||
          !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'b') return
      if (event.target instanceof HTMLElement &&
          event.target.closest('textarea, input, select, [contenteditable], [role=dialog], .monaco-editor, .cm-editor')) return
      event.preventDefault()
      if (hidden) setHidden(false)
      else if (matchMedia('(min-width: 960px)').matches) toggleDock()
      else setMobileOpen(true)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [hidden, toggleDock])

  const stored = useAppStore(s=>s.user)
  const [account,setAccount] = useState<{name:string;email:string;xp:number;streak:number}|null>(null)
  useEffect(()=>{
    if (stored) return
    const controller = new AbortController()
    fetch('/api/user',{signal:controller.signal}).then(r=>r.json()).then(result=>{
      if (result.ok) setAccount(result.data)
    }).catch(()=>undefined)
    return ()=>controller.abort()
  },[stored])
  const user = stored ?? account
  const xp = useAppStore(s=>s.xp) || user?.xp || 0
  const streak = useAppStore(s=>s.streak) || user?.streak || 0
  const { isDark, setPref } = usePrefs()

  const toggleHidden = useCallback(() => setHidden((h) => !h), [])
  const toggleMobile = useCallback(() => setMobileOpen((o) => !o), [])

  const current = NAV_ITEMS.find(item => isActivePath(pathname, routeForView(item.key)))
  const matches = (label: string) => label.toLowerCase().includes(query.trim().toLowerCase())
  const closeDirectory = () => { setMobileOpen(false); setQuery('') }

  if (hidden) {
    return (
      <button
        onClick={toggleHidden}
        className="fixed top-2 left-1/2 z-50 -translate-x-1/2 rounded-full border border-border bg-background/95 px-3 py-1.5 text-xs text-muted-foreground shadow-md backdrop-blur transition-colors hover:bg-accent"
        aria-label="Show top bar"
      >
        <ChevronDown className="h-3 w-3 inline mr-1" />
        Show menu
      </button>
    )
  }

  return (
    <>
      {/* Desktop top bar */}
      <header className="study-nav sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="flex h-14 items-center gap-3 px-3 sm:px-4">
          {/* Logo + collapse */}
          <Link href="/dashboard" className="flex shrink-0 items-center gap-2">
            <LernioLogoTile className="h-7 w-7" />
            <span className="nav-name">Lernio</span>
          </Link>

          {current && <div className="station-name"><span>/</span> {current.label}</div>}
          <nav aria-label="Study navigation" className="study-rail" onKeyDown={navigateStops}>
            <button type="button" className="rail-switch" onClick={toggleDock}
              aria-label={compact ? 'Expand dock' : 'Collapse dock'} aria-expanded={!compact}
              aria-controls="rail-routes" aria-keyshortcuts="Control+B Meta+B" title="Toggle dock (Ctrl/⌘ B)">
              <PanelLeftClose size={21}/><span>Campus line</span>
            </button>
            <div className="rail-scroll" id="rail-routes">
              {lines.slice(0, 2).map(line => (
                <div className="rail-zone" key={line.title}>
                  <p><span>{line.title}</span></p>
                  {line.stops.map(({ key, label, icon: Icon }) => {
                    const href = routeForView(key)
                    return <Link key={key} href={href} prefetch={false} aria-label={label}
                      aria-current={isActivePath(pathname, href) ? 'page' : undefined}>
                      <Icon size={19}/><span>{label}</span>
                    </Link>
                  })}
                </div>
              ))}
            </div>
            <button ref={directoryTrigger} type="button" className="rail-directory" onClick={toggleMobile}
              aria-expanded={mobileOpen} aria-haspopup="dialog" aria-label="More">
              <PanelsTopLeft size={20}/><span>All destinations</span>
            </button>
            <CampusLine />
          </nav>

          {/* Search + actions */}
          <div className="flex flex-1 items-center justify-end gap-1.5 md:flex-none">
            <button
              onClick={() => {
                const isMac = navigator.platform.includes('Mac')
                window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: isMac, ctrlKey: !isMac }))
              }}
              className="hidden items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent sm:flex"
              aria-label="Quick search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Search</span>
              <kbd className="hidden rounded border border-border px-1 font-mono text-[10px] lg:inline">{typeof navigator !== 'undefined' && navigator.platform.includes('Mac') ? '⌘K' : 'Ctrl K'}</kbd>
            </button>

            <FullscreenControl />
            <NotificationBell />

            {/* XP + Streak */}
            {user && <div className="hidden items-center gap-2 xl:flex">
              <div className="flex items-center gap-1 rounded-md bg-orange-500/10 px-2 py-1 text-xs font-medium text-orange-600">
                <Flame className="h-3.5 w-3.5" />
                {streak}
              </div>
              <div className="flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-1 text-xs font-medium text-amber-600">
                <Zap className="h-3.5 w-3.5" />
                {xp} XP
              </div>
            </div>}

            {/* Dark mode toggle */}
            <button
              onClick={() => setPref({ appearance: isDark ? 'light' : 'dark' })}
              className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* User avatar with dropdown (desktop) */}
            <UserMenu user={user} />

            {/* Hide bar button */}
            <button
              onClick={toggleHidden}
              className="hidden h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:flex"
              aria-label="Hide top bar"
            >
              <ChevronUp className="h-4 w-4" />
            </button>

            {/* Mobile menu button */}
            <button
              ref={mobileTrigger} aria-expanded={mobileOpen} onClick={toggleMobile}
              className="rail-mobile h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-accent"
              aria-label="Open menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={open => open ? setMobileOpen(true) : closeDirectory()}>
        <SheetContent side="left" className="campus-directory overflow-y-auto" aria-describedby={undefined}
          onOpenAutoFocus={event => {
            if (matchMedia('(max-width: 959px)').matches) {
              event.preventDefault()
              document.getElementById('study-menu-heading')?.focus()
            }
          }}
          onCloseAutoFocus={e => {
            e.preventDefault()
            const target = matchMedia('(min-width: 960px)').matches ? directoryTrigger : mobileTrigger
            target.current?.focus()
          }}>
          <div className="directory-banner">
            <SheetTitle><span id="study-menu-heading" tabIndex={-1}>Study menu</span></SheetTitle>
            <CampusLine />
          </div>
          <label className="directory-search">
            <Search size={18}/>
            <input type="search" aria-label="Find a destination" placeholder="Find a destination" value={query}
              onChange={event => setQuery(event.target.value)}
              onKeyDown={event => {
                if (event.key !== 'ArrowDown' && event.key !== 'Enter') return
                const first = event.currentTarget.closest('[role=dialog]')?.querySelector<HTMLAnchorElement>('a')
                if (event.key === 'ArrowDown') first?.focus()
                else if (query.trim()) first?.click()
              }} />
          </label>
          <nav aria-label="Campus directory" onKeyDown={navigateStops}>
            {lines.map(line => {
              const stops = line.stops.filter(item => matches(item.label))
              if (!stops.length) return null
              return <section key={line.title}>
                <h3>{line.title}</h3>
                {stops.map(({key, label, icon: Icon}) => {
                  const href = routeForView(key)
                  return <Link key={key} href={href} prefetch={false} onClick={closeDirectory}
                    aria-current={isActivePath(pathname, href) ? 'page' : undefined}>
                    <Icon size={18}/>{label}
                  </Link>
                })}
              </section>
            })}
            {!NAV_ITEMS.some(item => matches(item.label)) && ![...EXTRA_LINKS, {label:'Settings'}].some(item => matches(item.label)) &&
              <p role="status">No matching destinations. <button className="underline" onClick={() => setQuery('')}>Clear search</button></p>}
          </nav>
            {/* Divider */}
            <div className="my-3 border-t border-border" />

            {/* Extra links */}
            <div className="space-y-0.5">
              {EXTRA_LINKS.filter(link => matches(link.label)).map((link) => (
                <Link key={link.href} href={link.href} onClick={closeDirectory} className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground">
                  <link.icon className="h-4 w-4" />
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Quick actions */}
            <div className="space-y-0.5">
              {matches('Settings') && <Link
                href="/settings"
                onClick={closeDirectory}
                className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Settings className="h-4 w-4" />
                Settings
              </Link>}
              <button
                onClick={() => setPref({ appearance: isDark ? 'light' : 'dark' })}
                className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {isDark ? 'Light mode' : 'Dark mode'}
              </button>
              {user && (
                <button
                  onClick={() => { void signOutOnCurrentHost() }}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              )}
            </div>
        </SheetContent>
      </Sheet>
    </>
  )
}

// ─── User Menu (desktop dropdown with profile, settings, logout) ─────────────

function UserMenu({user}: {user:{name:string;email:string}|null}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  if (!user) return null

  const initials = user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="relative" ref={ref}
      onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false)}}
      onKeyDown={event=>{if(event.key==='Escape'){setOpen(false);ref.current?.querySelector('button')?.focus()}}}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 rounded-md px-1.5 py-1 transition-colors hover:bg-accent"
        aria-expanded={open} aria-label="User menu"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
          {initials}
        </span>
        <ChevronDown className="hidden h-3 w-3 text-muted-foreground sm:block" />
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-56 rounded-lg border border-border bg-popover shadow-lg">
          {/* User info */}
          <div className="border-b border-border p-3">
            <p className="text-sm font-semibold truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          </div>

          {/* Menu items */}
          <div className="p-1.5 space-y-0.5">
            <Link href="/profile" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
              <User className="h-4 w-4" />
              Profile
            </Link>
            <Link href="/settings" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
              <Settings className="h-4 w-4" />
              Settings
            </Link>
            <Link href="/feedback" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
              <MessageSquare className="h-4 w-4" />
              Send Feedback
            </Link>
            <Link href="/help" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
              <HelpCircle className="h-4 w-4" />
              Help Center
            </Link>

            {/* Divider */}
            <div className="my-1 border-t border-border" />

            {/* Logout */}
            <button
              onClick={() => { void signOutOnCurrentHost() }}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-red-600 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
