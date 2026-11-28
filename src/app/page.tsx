import type { Metadata } from 'next'
import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth'
import { PublicHeader } from '@/components/marketing/public-header'
import { PublicFooter } from '@/components/marketing/public-footer'
import { FAQ } from '@/components/marketing/faq'
import { AcademicIntelligenceOS } from '@/components/marketing/academic-intelligence-os'
import { LearningPath } from '@/components/marketing/learning-path'
import { LearningModesDemo } from '@/components/marketing/learning-modes-demo'
import { TutorDemo } from '@/components/marketing/tutor-demo'
import { ExamRevisionDemo } from '@/components/marketing/exam-revision-demo'
import { LabsSection } from '@/components/marketing/labs-section'
import { CampusSection } from '@/components/marketing/campus-section'
import { RolesSection } from '@/components/marketing/roles-section'
import { TrustSection } from '@/components/marketing/trust-section'
import { isRecoveryMode } from '@/lib/recovery-mode'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { alternates: { canonical: '/' } }

const hubs = [
  { title: 'Stack Attack!', subject: 'Data Structures', description: 'Trace algorithms, solve quizzes, practise code and challenge all six units.', code: 'DS', color: '#ffcf59', href: 'https://stackds.onrender.com' },
  { title: 'Object Quest', subject: 'Object Oriented Programming', description: 'Explore C++ concepts in the textbook studio, code playground and revision arcade.', code: 'C++', color: '#e4ccff', href: 'https://oopquest.onrender.com' },
  { title: 'Bit Quest', subject: 'Digital Techniques & Microprocessors', description: 'Work through logic gates, circuit diagrams, digital systems and 8051 concepts.', code: '01', color: '#ffb9d0', href: 'https://dtmquest.onrender.com' },
] as const

export default async function LandingPage() {
  const recovery = isRecoveryMode()
  const user = recovery ? null : await getCurrentUser().catch(() => null)
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader isAuthenticated={!!user} recovery={recovery} />
      <main className="quest-landing flex-1">
        <div className="quest-kicker mb-4">Lernio AI / Diploma engineering / Learning OS</div>
        {recovery && <p role="status" className="mb-5 rounded-lg border border-border bg-card p-4 text-sm font-semibold">Lernio account access is temporarily offline while we reconnect the existing database. The product demonstrations below are examples, not live account data. Additional study websites remain available.</p>}
        <section className="quest-hero">
          <div><span className="quest-kicker">Issue 01 · Your next level</span><h1>Study hard.<br /><em>Play smarter.</em></h1>
            <p>One workspace for learning, practice, exams and revision. Understand the difficult stuff, build real skills and make your study sessions count.</p>
            <div className="quest-actions">{!recovery && <Link className="quest-action" href={user ? '/dashboard' : '/sign-in'}>{user ? 'Open my dashboard' : 'Sign in to Lernio'} →</Link>}<a className="quest-action secondary" href="#lernio-features">Explore Lernio</a></div>
          </div>
          <svg className="quest-mascot" viewBox="0 0 320 280" role="img" aria-label="A cheerful illustrated study robot holding a pencil">
            <path d="M20 226h280M66 249h184" stroke="#292238" strokeWidth="3" strokeLinecap="round" opacity=".3"/>
            <path d="M52 59l-11-18m230 19 16-16m-6 104 20 8" stroke="#292238" strokeWidth="4" strokeLinecap="round"/>
            <path d="M163 43V22m-9 0h18" stroke="#292238" strokeWidth="5" strokeLinecap="round"/>
            <rect x="79" y="62" width="170" height="128" rx="27" fill="#292238" transform="translate(6 6)"/>
            <rect x="79" y="62" width="170" height="128" rx="27" fill="#fff8e6" stroke="#292238" strokeWidth="4"/>
            <rect x="95" y="79" width="138" height="78" rx="14" fill="#ffcf59" stroke="#292238" strokeWidth="4"/>
            <circle cx="133" cy="116" r="9" fill="#292238"/><circle cx="195" cy="116" r="9" fill="#292238"/><path d="M151 133q13 13 26 0" fill="none" stroke="#292238" strokeWidth="4" strokeLinecap="round"/>
            <path d="M118 171h91" stroke="#292238" strokeWidth="4" strokeLinecap="round" strokeDasharray="4 12"/>
            <rect x="115" y="190" width="98" height="50" rx="12" fill="#ffb9d0" stroke="#292238" strokeWidth="4"/>
            <path d="M141 240v15h-26m70-15v15h26M115 208L72 196m141 12 37-29" fill="none" stroke="#292238" strokeWidth="5" strokeLinecap="round"/>
            <path d="M252 185l22-80 15 5-22 80-13 18z" fill="#ffcf59" stroke="#292238" strokeWidth="3"/><path d="M274 105l4-12 15 4-4 13" fill="#ffb9d0" stroke="#292238" strokeWidth="3"/>
            <path d="M30 100h31v27H30z" fill="#ffb9d0" stroke="#292238" strokeWidth="3" transform="rotate(-10 45 114)"/><path d="M38 108l7 8 10-14" fill="none" stroke="#292238" strokeWidth="3"/>
          </svg>
        </section>
        <div id="lernio-features" className="quest-original-features">
          {recovery && <p className="quest-kicker pt-8">Original Lernio product overview · illustrative demonstrations</p>}
          <AcademicIntelligenceOS />
          <LearningPath />
          <LearningModesDemo />
          <TutorDemo />
          <ExamRevisionDemo />
          <LabsSection recovery={recovery} />
          <CampusSection />
          <RolesSection />
          <TrustSection />
        </div>
        <section className="quest-section" id="study-hubs"><div className="quest-kicker">Optional external resources · No account required</div><h2>Extra study playgrounds.</h2><div className="quest-hub-grid">
          {hubs.map(hub => <article className="quest-hub" key={hub.code}><div className="quest-hub-banner" style={{ background: hub.color }}><span>{hub.code}</span><span aria-hidden="true">↗</span></div><div className="quest-hub-copy"><div className="quest-kicker">{hub.subject}</div><h3>{hub.title}</h3><p>{hub.description}</p><a href={hub.href} className="quest-action secondary">Open study hub →</a></div></article>)}
        </div></section>
        <section className="quest-section" id="workspace"><div className="quest-kicker">Your personalised workspace</div><h2>Build a study routine that sticks.</h2><p className="mt-3 max-w-2xl text-muted-foreground">Sign in to access your curriculum, personal progress, AI tutor, planner, flashcards, practice tests and campus tools. The standalone study hubs remain separate from your Lernio account.</p><div className="quest-actions">{recovery ? <p className="text-sm text-muted-foreground">Account access will return after the database connection is restored.</p> : <Link className="quest-action" href={user ? '/dashboard' : '/sign-up'}>{user ? 'Go to dashboard' : 'Create an account'} →</Link>}</div></section>
        <FAQ />
      </main>
      <PublicFooter recovery={recovery} />
    </div>
  )
}
