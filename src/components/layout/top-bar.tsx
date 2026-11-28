'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { useAppStore } from '@/store/app-store'
import { LernioLogoTile } from '@/components/brand/lernio-logo'
import {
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
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog'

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
  { key: 'practice', label: 'Practice', icon: PenTool },
  { key: 'tutor', label: 'AI Tutor', icon: Bot },
  { key: 'labs', label: 'Labs', icon: FlaskConical },
  { key: 'coding', label: 'Coding Lab', icon: Code2 },
  { key: 'exams', label: 'Exams', icon: FileText },
  { key: 'revision', label: 'Revision', icon: RotateCw },
  { key: 'materials', label: 'Materials', icon: Library },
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
  { href: '/feedback', label: 'Feedback', icon: MessageSquare },
  { href: '/help', label: 'Help Center', icon: HelpCircle },
]

function isActivePath(pathname: string, href: string) {
  if (href === '/dashboard' && pathname === '/dashboard') return true
  if (href !== '/dashboard' && pathname.startsWith(href)) return true
  return false
}

const DOCK_KEYS: ViewKey[] = ['dashboard','learn','materials','practice','revision','exams','tutor','labs','coding','planner']
const DOCK_TONES = ['#ffcf59','#c6e7ac','#e2c9ff','#ffb9d0','#a9dcf5','#f7dca0','#d9c3fa','#b8e8d5','#ffbd91','#c1d5ff']
const MOBILE_KEYS: ViewKey[] = ['dashboard','learn','practice','tutor']
const DESCRIPTIONS: Partial<Record<ViewKey,string>> = {learn:'Explore your curriculum, one unit at a time.',materials:'Your textbooks, notes and curated study resources.',practice:'Train your skills with questions and feedback.',revision:'Recall, repeat and remember.',exams:'Prepare with timed tests and exam practice.',tutor:'Ask questions and work through difficult concepts.',labs:'Experiment, explore and learn by doing.',coding:'Build your programming skills hands-on.',planner:'Organise your next study sessions.',analytics:'See your progress and find your next focus.',class:'Connect with your classroom.',attendance:'Keep track of your attendance.',community:'Learn together.',leaderboard:'Celebrate learning progress.',achievements:'See your milestones.',notifications:'Stay up to date.',profile:'Manage your student profile.'}

export function TopBar() {
  const pathname = usePathname() || '/'
  const [launcherOpen, setLauncherOpen] = useState(false)
  const user = useAppStore(s => s.user)
  const xp = useAppStore(s => s.xp)
  const streak = useAppStore(s => s.streak)
  const { pref, setPref } = usePrefs()
  const isDark = pref.appearance === 'dark'
  const current = NAV_ITEMS.find(item => isActivePath(pathname, routeForView(item.key)))
  const openSearch = () => {
    const isMac = navigator.platform.includes('Mac')
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: isMac, ctrlKey: !isMac }))
  }
  return <>
    <header className="quest-topbar sticky top-0 z-40 border-b border-border bg-background">
      <div className="quest-menubar">
        <Link href="/dashboard" className="flex shrink-0 items-center gap-2 font-bold"><LernioLogoTile className="h-8 w-8" /><span className="hidden sm:inline">Lernio.</span></Link>
        <span className="quest-current">{current?.label || 'Workspace'}</span>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={openSearch} className="quest-menu-button" aria-label="Quick search"><Search className="h-4 w-4"/><span className="hidden sm:inline">Search</span></button>
          <span className="hidden sm:flex items-center gap-1 text-xs font-semibold"><Flame className="h-4 w-4 text-orange-500"/>{streak}</span>
          <span className="hidden sm:flex items-center gap-1 text-xs font-semibold"><Zap className="h-4 w-4 text-amber-500"/>{xp} XP</span>
          <NotificationBell />
          <button className="quest-menu-button" aria-label="Toggle appearance" onClick={() => setPref({ appearance: (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) ? 'light' : 'dark' })}>{isDark ? <Sun className="h-4 w-4"/> : <Moon className="h-4 w-4"/>}</button>
          <UserMenu user={user} isDark={isDark} setPref={setPref} />
        </div>
      </div>
    </header>
    {current && current.key !== "dashboard" && pathname === routeForView(current.key) && <div className="quest-workspace-strip" style={{"--quest-route-tone": DOCK_TONES[Math.max(0, DOCK_KEYS.indexOf(current.key)) % DOCK_TONES.length]} as React.CSSProperties}><span className="quest-workspace-icon"><current.icon /></span><div><p className="quest-strip-kicker">LERNIO / {current.label.toUpperCase()}</p><p className="quest-strip-copy">{DESCRIPTIONS[current.key]}</p></div><button className="quest-strip-apps" onClick={()=>setLauncherOpen(true)}>All apps <Menu className="h-4 w-4"/></button></div>}
    <nav className="quest-dock" aria-label="Lernio application dock">
      {DOCK_KEYS.map((key, i) => {
        const item = NAV_ITEMS.find(n => n.key === key)!
        const href = routeForView(key)
        return <Link key={key} href={href} aria-label={item.label} aria-current={isActivePath(pathname,href) ? 'page' : undefined} className={'quest-dock-item'+(MOBILE_KEYS.includes(key)?' quest-dock-mobile':'')} onClick={() => useAppStore.getState().setView(key)}>
          <span className="quest-dock-tooltip" aria-hidden="true">{item.label}</span>
          <span className="quest-dock-icon" style={{background:DOCK_TONES[i]}}><item.icon strokeWidth={2.1} /></span>
          <span className="quest-dock-label" aria-hidden="true">{item.label}</span>
        </Link>
      })}
      <span className="quest-dock-divider" aria-hidden="true"/>
      <Dialog open={launcherOpen} onOpenChange={setLauncherOpen}>
        <DialogTrigger asChild><button className="quest-dock-item quest-dock-mobile" aria-label="Open all apps"><span className="quest-dock-tooltip" aria-hidden="true">All apps</span><span className="quest-dock-icon" style={{background:'#fff4dc'}}><Menu strokeWidth={2.1}/></span><span className="quest-dock-label" aria-hidden="true">Apps</span></button></DialogTrigger>
        <DialogContent className="quest-launchpad max-h-[80dvh] overflow-auto sm:max-w-2xl">
          <DialogTitle>Launchpad</DialogTitle><DialogDescription>Pick your next study quest.</DialogDescription>
          <div className="quest-launchpad-grid">
            {NAV_ITEMS.map((item,i) => <Link href={routeForView(item.key)} key={item.key} aria-current={isActivePath(pathname,routeForView(item.key))?'page':undefined} onClick={()=>{useAppStore.getState().setView(item.key);setLauncherOpen(false)}}><span style={{background:DOCK_TONES[i%DOCK_TONES.length]}}><item.icon/></span>{item.label}</Link>)}
            {EXTRA_LINKS.map(item=><Link key={item.href} href={item.href} onClick={()=>setLauncherOpen(false)}><span style={{background:'#fff4dc'}}><item.icon/></span>{item.label}</Link>)}
            <Link href="/settings" onClick={()=>setLauncherOpen(false)}><span style={{background:'#fff4dc'}}><Settings/></span>Settings</Link>
          </div>
        </DialogContent>
      </Dialog>
    </nav>
  </>
}

// ─── User Menu (desktop dropdown with profile, settings, logout) ─────────────

function UserMenu({ user, isDark, setPref }: { user: { name: string; email: string } | null; isDark: boolean; setPref: (p: any) => void }) {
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
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 rounded-md px-1.5 py-1 transition-colors hover:bg-accent"
        aria-label="User menu"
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
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
