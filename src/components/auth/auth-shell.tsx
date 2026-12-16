'use client'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft, BookOpen, Brain, CircuitBoard, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import { LernioBrandLockup } from '@/components/brand/lernio-logo'

export const authInputClass =
  'h-11 rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-none outline-none transition placeholder:text-muted-foreground hover:border-strong focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15'

export const authSelectClass =
  'h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition hover:border-strong focus:border-primary focus:ring-4 focus:ring-primary/15'

export const authPrimaryButtonClass =
  'min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:ring-primary/25'

export const authSecondaryButtonClass =
  'min-h-11 rounded-lg border border-input bg-background px-4 text-sm font-semibold text-foreground shadow-none transition hover:bg-muted focus-visible:ring-primary/15'

export function GoogleMark() {
  return (
    <svg className="h-5 w-5" aria-hidden="true" focusable="false" viewBox="0 0 48 48">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.5 24c0-1.55-.15-3.24-.47-4.78H24v9.03h12.72c-.55 2.87-2.17 5.31-4.62 6.95l7.19 5.57C43.5 36.32 46.5 30.82 46.5 24z"
      />
      <path
        fill="#FBBC05"
        d="M10.54 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.98-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.19-5.57c-2.2 1.47-5.01 2.38-8.7 2.38-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  )
}

export function AuthShell({ eyebrow, title, description, backHref='/', backLabel='Back', children, className }: { eyebrow:string;title:string;description:string;backHref?:string;backLabel?:string;children:ReactNode;className?:string }) {
  return <main className="quest-auth">
    <section className="quest-auth__illustration" aria-label="Your Lernio study studio">
      <LernioBrandLockup href="/" size="md" subtitle="Study studio"/>
      <div className="quest-auth__copy"><p className="ql-kicker">FIELD GUIDE / STUDENT EDITION</p><h2>Every great idea starts with <em>a question.</em></h2><p>A small step into a bigger world of learning.</p></div>
      <div className="quest-auth__desk">
        <div className="quest-auth__paper quest-auth__paper--one" aria-hidden="true"/><div className="quest-auth__paper quest-auth__paper--two" aria-hidden="true"/>
        <div className="quest-auth__notebook"><span className="ql-kicker">YOUR WORKSPACE / 01</span><strong>Ready.<br/>Set. Learn.</strong><div className="quest-auth__tiles">{[{name:'Read',icon:BookOpen},{name:'Recall',icon:Brain},{name:'Build',icon:CircuitBoard},{name:'Ask LEO',icon:Sparkles}].map(({name,icon:Icon})=><div key={name}><Icon size={24}/><span>{name}</span></div>)}</div></div>
      </div>
      <p className="ql-kicker">CWIT / R23 / COMP &amp; CIoT</p>
    </section>
    <section className="quest-auth__form">
      <div className="quest-auth__nav"><LernioBrandLockup href="/" size="sm" subtitle="Study studio"/><Link href={backHref} className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md px-2 text-sm font-semibold hover:bg-muted"><ArrowLeft size={16}/>{backLabel}</Link></div>
      <div className="quest-auth__center"><div className={cn('quest-auth__form-inner',className)}><p className="ql-kicker text-primary">{eyebrow}</p><h1>{title}</h1><p className="quest-auth__description">{description}</p><div className="quest-auth__card">{children}</div><p className="quest-auth__footer">Lernio study studio · <Link href="/privacy">Privacy</Link> · <Link href="/support">Support</Link></p></div></div>
    </section>
  </main>
}
