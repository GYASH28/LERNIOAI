'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { Search, Sun, Moon, LogOut, Settings, UserRound } from 'lucide-react'
import { LernioLogoTile } from '@/components/brand/lernio-logo'
import { NotificationBell } from '@/components/navbar/notification-bell'
import { usePrefs } from '@/components/theme-provider'
import { routeByPath } from '@/lib/routes'
import { QuestDock } from './quest-dock'

export function TopBar() {
  const pathname = usePathname() || '/dashboard'
  const { pref, setPref } = usePrefs()
  const current = routeByPath('/' + pathname.split('/')[1])?.label ?? 'Workspace'
  const dark = pref.appearance === 'dark'
  const toggleAppearance = () => setPref({ appearance: document.documentElement.classList.contains('dark') ? 'light' : 'dark' })
  const search = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))
  async function logout() {
    try {
      await signOut({ redirect: false, callbackUrl: '/sign-in' })
      window.location.assign('/sign-in')
    } catch {
      window.alert('Could not sign out. Please check your connection and retry.')
    }
  }

  return (
    <>
      <header className="quest-menubar">
        <Link href="/dashboard" className="quest-menubar__brand" aria-label="Lernio home">
          <LernioLogoTile size="sm" />
          <span>Lernio<span className="quest-menubar__edition"> / Studio</span></span>
        </Link>
        <span className="quest-menubar__location"><span aria-hidden="true">/</span> {current}</span>
        <div className="quest-menubar__actions">
          <button type="button" className="quest-menubar__search" onClick={search} aria-label="Search Lernio"><Search size={17}/><span>Search lessons and tools</span><kbd>Ctrl K</kbd></button>
          <NotificationBell />
          <button type="button" className="quest-menubar__icon" aria-label={pref.appearance === 'system' ? 'Toggle appearance' : dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleAppearance}>{dark ? <Sun size={18}/> : <Moon size={18}/>}</button>
          <Link href="/profile" className="quest-menubar__icon" aria-label="Profile"><UserRound size={18}/></Link>
          <Link href="/settings" className="quest-menubar__icon quest-menubar__optional" aria-label="Settings"><Settings size={18}/></Link>
          <button type="button" className="quest-menubar__icon" onClick={() => void logout()} aria-label="Sign out"><LogOut size={18}/></button>
        </div>
      </header>
      <QuestDock />
    </>
  )
}
